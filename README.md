# 宇宙的底层代码 · Light Shines Again

**DSH 物理学史典藏馆** —— 以评书科普之笔，串联从古希腊星海到当代物理前沿的壮阔思想长河，全书七大卷（序幕 + 第 1–25 回）现已完整收官！全馆收录 130 幅公版馆藏历史肖像、手稿与实验仪器图版（含 18 件 AI 2.5D 立体浮雕与首件 Sculta 纯 Rust 360° 真 3D 牛顿反射望远镜）、177 篇权威原始文献（125 篇一手原典全部挂接真实原文/DOI 直达链接）与史学参考，以及多角色有声广播剧。

- **在线典藏馆**：https://xhd974422-coder.github.io/light-shines-again/
- **当前进度**：**全本完结**（序幕 + 第一至第七卷共 26 篇，超 14.5 万字）

## 目录结构

- `00-*.md` ~ `25-*.md`、`OUTLINE.md`：全书书稿与总纲
- `images/`：高清公版馆藏原图
- `audio/`：有声广播剧母带与音效素材
- `build_site.py`：静态展馆构建脚本（分片 JSON + WebP 图版 + AAC 音频压缩）
- `serve_local.py`：支持 HTTP 206 Range 音频拖动的本地预览服务
- `site/`：静态网页发布成品（通过 GitHub Actions 自动部署至 GitHub Pages）
