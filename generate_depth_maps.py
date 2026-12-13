#!/usr/bin/env python3
"""
使用本地 Depth-Anything-V2-Small ONNX 模型，为 DSH 物理学史典藏馆的博物馆真品图版
生成高精度 2.5D 深度图（Depth Map），输出至 depth/<stem>.webp（约 15-30 KB/张）。

用法：
  .venv-tts/bin/python generate_depth_maps.py           # 默认为精选镇馆名作生成深度图
  .venv-tts/bin/python generate_depth_maps.py --all     # 为 images/ 下全部藏品生成深度图
"""
import argparse
import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
IMG_DIR = ROOT / "images"
DEPTH_DIR = ROOT / "depth"
MODEL_PATH = ROOT / ".models" / "depth-anything-v2-small.onnx"

# 首批 16 件极具立体纵深感的镇馆名作（覆盖首页 5 件镇馆珍品 + 五大卷最具代表性的肖像/群像/仪器）
CURATED_STEMS = [
    "01-copernicus",
    "02-tycho-brahe",
    "03-galileo-telescope",
    "04-galileo-portrait",
    "05-newton-portrait",
    "05-newton-telescope",
    "07-watt-steam-engine",
    "10-boltzmann-grave",
    "12-leyden-jar",
    "13-faraday-iron-ring",
    "14-maxwell-portrait",
    "15-michelson-morley-apparatus",
    "16-einstein-patent-office",
    "17-leiden-1923-group",
    "19-rutherford-lab",
    "21-solvay-1927",
    "21-einstein-bohr-1925",
    "21-john-bell-portrait",
]

MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(1, 3, 1, 1)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(1, 3, 1, 1)


def load_session() -> ort.InferenceSession:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Missing ONNX model: {MODEL_PATH}")
    providers = ort.get_available_providers()
    # CoreML on Apple Silicon can occasionally fail on dynamic ViT ops; prefer CPU with multi-threads for stability & ~0.4s/img
    sess_opts = ort.SessionOptions()
    sess_opts.intra_op_num_threads = 6
    sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    return ort.InferenceSession(str(MODEL_PATH), sess_options=sess_opts, providers=["CPUExecutionProvider"])


def estimate_depth(sess: ort.InferenceSession, img_path: Path, out_path: Path) -> None:
    input_name = sess.get_inputs()[0].name
    img = Image.open(img_path).convert("RGB")
    orig_w, orig_h = img.size

    # Depth-Anything-V2 standard 518x518 input
    inp_img = img.resize((518, 518), Image.Resampling.BICUBIC)
    arr = np.asarray(inp_img, dtype=np.float32) / 255.0
    arr = np.transpose(arr, (2, 0, 1))[None, ...]
    arr = (arr - MEAN) / STD

    pred = sess.run(None, {input_name: arr})[0]
    depth = np.squeeze(pred).astype(np.float32)

    # Robust percentile normalization (2% - 99%) to preserve smooth subject-background separation
    lo = np.percentile(depth, 2.0)
    hi = np.percentile(depth, 99.0)
    if hi - lo < 1e-6:
        norm = np.zeros_like(depth)
    else:
        norm = np.clip((depth - lo) / (hi - lo), 0.0, 1.0)

    # Gentle gamma curve so foreground pops gracefully without harsh steps
    norm = np.power(norm, 0.92)
    depth_u8 = (norm * 255.0).round().astype(np.uint8)

    # Output at moderate resolution (max 512px) with mild Gaussian smoothing for butter-smooth WebGL parallax
    scale = min(512 / max(orig_w, orig_h), 1.0)
    out_w = max(64, int(round(orig_w * scale)))
    out_h = max(64, int(round(orig_h * scale)))
    d_img = Image.fromarray(depth_u8, mode="L").resize((out_w, out_h), Image.Resampling.BICUBIC)
    d_img = d_img.filter(ImageFilter.GaussianBlur(radius=1.4))

    DEPTH_DIR.mkdir(parents=True, exist_ok=True)
    d_img.save(out_path, format="WEBP", quality=84, method=6)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true", help="Generate depth maps for all images in images/")
    parser.add_argument("--force", action="store_true", help="Regenerate even if output exists")
    args = parser.parse_args()

    all_imgs = {
        p.stem: p
        for p in sorted(IMG_DIR.iterdir())
        if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
    }

    if args.all:
        targets = list(all_imgs.values())
    else:
        targets = [all_imgs[s] for s in CURATED_STEMS if s in all_imgs]

    print(f"Loading Depth-Anything-V2-Small ONNX ({len(targets)} targets)...")
    sess = load_session()

    built = 0
    t0 = time.time()
    for idx, img_path in enumerate(targets, 1):
        out_path = DEPTH_DIR / f"{img_path.stem}.webp"
        if out_path.exists() and not args.force and out_path.stat().st_mtime >= img_path.stat().st_mtime:
            print(f"[{idx}/{len(targets)}] SKIP {out_path.name} (cached)")
            continue
        ts = time.time()
        estimate_depth(sess, img_path, out_path)
        kb = out_path.stat().st_size / 1024
        print(f"[{idx}/{len(targets)}] OK {out_path.name} ({kb:.1f} KB, {time.time()-ts:.2f}s)")
        built += 1

    print(f"Done: generated {built} depth maps in {time.time()-t0:.1f}s.")


if __name__ == "__main__":
    main()
