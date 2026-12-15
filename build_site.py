#!/usr/bin/env python3
"""
将物理学史书稿 Markdown、博物馆插图与广播剧音频编译为轻量按需加载静态站点：
  - site/data/catalog.json          (~12 KB)  首屏目录、统计与馆藏图录索引
  - site/data/chapters/<id>.json    (~12 KB)  按章懒加载正文 Markdown
  - site/data/search-index.json               打开全局检索 (/) 时才按需加载的纯文本索引
  - site/images/*.webp                        增量压缩为高清 WebP（根目录原图保持不动）
  - site/audio/*.m4a                          增量转为 Apple AAC (aac_at 32k + faststart)
  - 可选 audio-manifest.json                  支持把任意章节音频指向外部 CDN (如 Cloudflare R2)
"""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE_DIR = ROOT / "site"
DATA_DIR = SITE_DIR / "data"
CHAPTERS_DIR = DATA_DIR / "chapters"
SITE_IMG_DIR = SITE_DIR / "images"
SRC_IMG_DIR = ROOT / "images"
SITE_DEPTH_DIR = SITE_DIR / "depth"
SRC_DEPTH_DIR = ROOT / "depth"
SITE_MODELS_DIR = SITE_DIR / "models"
SRC_MODELS_DIR = ROOT / "models"
SITE_AUDIO_DIR = SITE_DIR / "audio"
SRC_AUDIO_DIR = ROOT / "audio"
AUDIO_MANIFEST_PATH = ROOT / "audio-manifest.json"
SOURCES_PATH = ROOT / "sources.json"

# 馆藏展品对应的 360° 真 3D 模型（Sculta 纯 Rust 严格水密导出 .glb）
MODELS_MAP = {
    "images/05-newton-telescope.webp": "models/newton-telescope-1672.glb",
}


def find_ffmpeg() -> str:
    venv_bin = ROOT / ".venv-tts/lib/python3.9/site-packages/imageio_ffmpeg/binaries"
    if venv_bin.exists():
        for p in venv_bin.glob("ffmpeg*"):
            if p.is_file():
                return str(p)
    found = shutil.which("ffmpeg")
    if found:
        return found
    raise RuntimeError("ffmpeg not found (expected in .venv-tts or PATH)")


FFMPEG = find_ffmpeg()

# 七大卷全景目录（未写章节自动以预告态展示）
VOLUMES_META = [
    {
        "id": "prologue",
        "num": "序幕",
        "title": "仰望星空",
        "subtitle": "在物理还叫“哲学”的年代",
        "era": "公元前6世纪 — 15世纪",
        "chapters": [
            {"id": "00", "file": "00-序幕-仰望星空.md", "label": "序幕", "title": "仰望星空——在物理还叫“哲学”的年代", "hook": "掉进干井的老头、统治两千年的常识，与浴缸里的狂奔", "era": "公元前6世纪—1543"}
        ],
    },
    {
        "id": "vol1",
        "num": "第一卷",
        "title": "天地归一",
        "subtitle": "经典力学的诞生",
        "era": "16 — 18世纪",
        "chapters": [
            {"id": "01", "file": "01-第一卷-第1回-哥白尼的临终之书与第谷的黄金鼻子.md", "label": "第1回", "title": "哥白尼的临终之书与第谷的黄金鼻子", "hook": "病榻上的临终之书，与戴着金属假鼻子砸碎水晶天球的丹麦贵族", "era": "1543 — 1601"},
            {"id": "02", "file": "02-第一卷-第2回-火星轨道上的十年苦战.md", "label": "第2回", "title": "火星轨道上的十年苦战——天空立法者开普勒", "hook": "算坏九百页草稿，只为死磕那抹不掉的“八角分”误差", "era": "1595 — 1630"},
            {"id": "03", "file": "03-第一卷-第3回-望远镜与斜面.md", "label": "第3回", "title": "望远镜与斜面——伽利略的“常识爆破”", "hook": "亲手磨出二十倍镜筒，在斜面上把亚里士多德的常识炸成粉末", "era": "1609 — 1642"},
            {"id": "04", "file": "04-第一卷-第4回-瘟疫中的奇迹年.md", "label": "第4回", "title": "瘟疫中的奇迹年——牛顿如何给宇宙立法", "hook": "瘟疫农舍里的十八个月，用一门高山大炮把苹果与明月锁成一回事", "era": "1665 — 1727"},
            {"id": "05", "file": "05-第一卷-第5回-从力到路径.md", "label": "第5回", "title": "从“力”到“路径”——经典力学的终极美学", "hook": "一本没有插图的奇书，彻底甩开“力”，用路径与能量重写宇宙", "era": "1684 — 1833"},
        ],
    },
    {
        "id": "vol2",
        "num": "第二卷",
        "title": "火与秩序",
        "subtitle": "热力学与统计物理",
        "era": "18 — 19世纪",
        "chapters": [
            {"id": "06", "file": "06-第二卷-第6回-蒸汽机里的秘密与早逝的天才.md", "label": "第6回", "title": "蒸汽机里的秘密与早逝的天才——瓦特与卡诺", "hook": "吃煤的铁怪物与三十六岁早逝的天才，划下全宇宙热机效率天花板", "era": "1765 — 1832"},
            {"id": "07", "file": "07-第二卷-第7回-蜜月里的温度计.md", "label": "第7回", "title": "蜜月里的温度计——能量守恒的诞生", "hook": "热带水手鲜红的静脉血，与度蜜月时拎着温度计爬瀑布的新郎", "era": "1840 — 1847"},
            {"id": "08", "file": "08-第二卷-第8回-时间之箭与宇宙热寂.md", "label": "第8回", "title": "时间之箭与宇宙热寂——克劳修斯、开尔文与熵增定律", "hook": "账本平了，时间却绝不回头——那个令十九世纪战栗的“熵”字", "era": "1850 — 1906"},
            {"id": "09", "file": "09-第二卷-第9回-一个人的战争.md", "label": "第9回", "title": "一个人的战争——玻尔兹曼与墓碑上的公式", "hook": "对着大半个欧洲吵了一辈子，最后把一行概率公式刻上维也纳墓碑", "era": "1877 — 1906"},
        ],
    },
    {
        "id": "vol3",
        "num": "第三卷",
        "title": "无形之网",
        "subtitle": "电、磁与光的伟大统一",
        "era": "17 — 19世纪",
        "chapters": [
            {"id": "10", "file": "10-第三卷-第10回-光的百年公案.md", "label": "第10回", "title": "光的百年公案——微粒还是波？", "hook": "一张小硬纸片劈出明暗条纹，与圆影正中心那颗“打脸”泊松的白点", "era": "1666 — 1850"},
            {"id": "11", "file": "11-第三卷-第11回-引雷电下凡让磁针偏转.md", "label": "第11回", "title": "引雷电下凡，让磁针偏转", "hook": "雷雨里的丝绸风筝、称量百万分之一克的银丝扭秤，与讲台上猛然一抖的指南针", "era": "1746 — 1820"},
            {"id": "12", "file": "12-第三卷-第12回-装订工的逆袭.md", "label": "第12回", "title": "装订工的逆袭——法拉第与“场”的觉醒", "hook": "小学没毕业的装订学徒，用一只软铁环拧开电气时代，用铁屑画出了宇宙的“场”", "era": "1813 — 1857"},
            {"id": "13", "file": "13-第三卷-第13回-四行方程定乾坤.md", "label": "第13回", "title": "四行方程定乾坤——麦克斯韦织出光之网", "hook": "补上“位移电流”那半步对称，纸上蹦出光速，八年后教室里隔空跳出蓝火花", "era": "1861 — 1888"},
        ],
    },
    {
        "id": "vol4",
        "num": "第四卷",
        "title": "重塑时空",
        "subtitle": "相对论的降临",
        "era": "20世纪初",
        "chapters": [
            {"id": "14", "file": "14-第四卷-第14回-最伟大的失败实验.md", "label": "第14回", "title": "最伟大的“失败实验”——以太失踪案", "hook": "泡在水银槽里的数吨砂岩转盘，测出一场震撼物理学的“零结果”", "era": "1887 — 1904"},
            {"id": "15", "file": "15-第四卷-第15回-专利局的奇迹年.md", "label": "第15回", "title": "专利局的奇迹年——时间不再绝对", "hook": "从磁铁与线圈的不对称到伯尔尼钟楼，二十六岁小职员半年劈开四维时空与质能方程", "era": "1905 — 1908"},
            {"id": "16", "file": "16-第四卷-第16回-人生最快乐的思想.md", "label": "第16回", "title": "人生最快乐的思想——把引力变成时空弯曲", "hook": "从屋顶下坠的粉刷匠到1919年跨越战火的日全食，把万有引力写成弯曲时空的几何交响", "era": "1907 — 1919"},
        ],
    },
    {
        "id": "vol5",
        "num": "第五卷",
        "title": "微观狂飙",
        "subtitle": "量子力学的诞生与百年论战",
        "era": "20世纪前半叶",
        "chapters": [
            {"id": "17", "file": "17-第五卷-第17回-绝望中的孤注一掷.md", "label": "第17回", "title": "绝望中的孤注一掷——普朗克劈开能量子", "hook": "一场周日下午茶与一只烧红的铁炉子，逼出最守旧绅士的“绝望之举”，从此能量不再连续", "era": "1900 — 1923"},
            {"id": "18", "file": "18-第五卷-第18回-原子内部的太阳系.md", "label": "第18回", "title": "原子内部的太阳系与“拼凑奇迹”", "hook": "重型炮弹被薄金箔弹回脸上，卢瑟福轰出原子核，玻尔凭三条蛮横禁令破译氢光谱密码", "era": "1897 — 1914"},
            {"id": "19", "file": "19-第五卷-第19回-群星闪耀时.md", "label": "第19回", "title": "1925—1927群星闪耀时", "hook": "北海孤岛矩阵、雪山木屋波函数、概率脚注与预言反物质的孤高天才，三年重写微观法则", "era": "1924 — 1932"},
            {"id": "20", "file": "20-第五卷-第20回-上帝掷骰子吗.md", "label": "第20回", "title": "上帝掷骰子吗？——世纪大辩论", "hook": "从1927索尔维交锋、光子箱反杀与薛定谔的猫，到贝尔黑板两道生死线的半世纪终审", "era": "1927 — 2022"},
        ],
    },
    {
        "id": "vol6",
        "num": "第六卷",
        "title": "粒子深渊与宇宙史诗",
        "subtitle": "标准模型与现代宇宙学",
        "era": "20世纪中后期至今",
        "chapters": [
            {"id": "21", "file": "21-第六卷-第21回-对称性的终极密码.md", "label": "第21回", "title": "对称性的终极密码——诺特、杨-米尔斯与希格斯", "hook": "从无薪讲师的一纸守恒密码、费曼火柴棒与泡利冷场拷问，到四十八年苦寻终现的125 GeV希格斯粒子", "era": "1918 — 2012"},
            {"id": "22", "file": "22-第六卷-第22回-镜子里的世界不对称.md", "label": "第22回", "title": "镜子里的世界不对称——夸克与标准模型", "hook": "低温钴-60一击震碎镜像铁律，从盖尔曼夸克、电弱统一到渐近自由，17种基本粒子终成标准模型", "era": "1956 — 2012"},
            {"id": "23", "file": "23-第六卷-第23回-膨胀的星海与创世余晖.md", "label": "第23回", "title": "膨胀的星海与创世余晖", "hook": "勒维特造父变星量天尺与哈勃红笔VAR!拆掉宇宙围墙，贝尔实验室刷完鸽子粪听见138亿年前3K创世余温", "era": "1912 — 2018"},
            {"id": "24", "file": "24-第六卷-第24回-黑洞引力波与宇宙的暗面.md", "label": "第24回", "title": "黑洞、引力波与宇宙的暗面", "hook": "从钱德拉塞卡极限与霍金辐射、LIGO时空啾声和首张M87*黑洞照，到鲁宾暗物质与爱因斯坦废棋Λ的王者归来", "era": "1930 — 2022"},
        ],
    },
    {
        "id": "vol7",
        "num": "第七卷",
        "title": "新世纪的乌云",
        "subtitle": "未竟的统一之路（全书尾声）",
        "era": "当代与未来",
        "chapters": [
            {"id": "25", "file": "25-第七卷-第25回-两座圣殿的裂痕与下一场革命.md", "label": "第25回", "title": "两座圣殿的裂痕与下一场革命", "hook": "普朗克尺度的世纪碰撞、弦论与圈量子引力、黑洞全息与多者异也，从米利都枯井望向下一场破晓", "era": "1972 — 未来"},
        ],
    },
]


def classify_image(src: str, caption: str) -> str:
    text = (src + " " + caption).lower()
    if any(k in text for k in ["portrait", "肖像", "半身像", "沉思像", "浮雕像", "kelvin", "boltzmann-portrait", "mach-portrait"]):
        return "portrait"
    if any(k in text for k in ["telescope", "quadrant", "steam-engine", "apparatus", "lens", "voltaic-pile", "leyden-jar", "iron-ring", "faraday-disk", "horn-antenna", "fridge", "cryostat", "deep-field", "望远镜", "象限仪", "蒸汽机", "实验装置", "透镜", "电堆", "莱顿瓶", "铁环", "发电机", "天线", "制冷机", "实物"]):
        return "instrument"
    if any(k in text for k in ["manuscript", "principia", "fluxion", "calculus", "platonic", "mars", "cannonball", "moon", "titlepage", "grave", "interference", "arago-spot", "torsion-balance", "field-lines", "lecture", "vortices", "tartan-ribbon", "electrodynamics", "emc2", "zytglogge", "eclipse-negative", "ptr-berlin", "blackbody", "rutherford-lab", "bohr-atom-model", "franck-hertz-curve", "anderson-positron", "feynman-diagram", "higgs-cms-event", "omega-minus-bubble", "standard-model", "planck-cmb", "ligo-gw150914", "eht-m87-blackhole", "galaxy-rotation-curve", "bullet-cluster", "手稿", "扉页", "原页", "原图", "原刊", "铜版画", "轨道图", "素描", "论文", "墓碑", "实拍图", "讲座", "彩色照片", "插图", "钟楼", "底片", "老照片", "对比图", "示意图", "曲线", "费曼图", "重建图", "周期表", "全天", "波形", "黑洞照片", "观测图"]):
        return "manuscript"
    return "portrait"


def strip_top_headings(md: str) -> str:
    lines = md.splitlines()
    out = []
    skipped_h1 = False
    skipped_h2 = False
    for line in lines:
        if not skipped_h1 and line.startswith("# "):
            skipped_h1 = True
            continue
        if skipped_h1 and not skipped_h2 and line.startswith("## "):
            skipped_h2 = True
            continue
        out.append(line)
    return "\n".join(out).strip()


def sync_images_webp() -> dict:
    """增量将 images/* 转为高质量轻量 WebP（最大边 880px），返回原相对路径 -> webp 相对路径映射。"""
    SITE_IMG_DIR.mkdir(parents=True, exist_ok=True)
    src_to_webp = {}
    valid_outputs = set()

    if SRC_IMG_DIR.exists():
        for img in sorted(SRC_IMG_DIR.iterdir()):
            if not img.is_file() or img.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            out_name = f"{img.stem}.webp"
            out_path = SITE_IMG_DIR / out_name
            valid_outputs.add(out_name)
            src_to_webp[f"images/{img.name}"] = f"images/{out_name}"

            needs_build = (not out_path.exists()) or (out_path.stat().st_mtime < img.stat().st_mtime)
            if needs_build:
                cmd = [
                    FFMPEG, "-y", "-i", str(img),
                    "-vf", "scale='min(880,iw)':'min(880,ih)':force_original_aspect_ratio=decrease",
                    "-c:v", "libwebp", "-quality", "76", "-compression_level", "6",
                    str(out_path),
                ]
                subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Clean stale non-webp or removed images inside site/images/
    for existing in list(SITE_IMG_DIR.iterdir()):
        if existing.is_file() and existing.name not in valid_outputs:
            existing.unlink()

    return src_to_webp


def sync_depth_maps() -> dict:
    """增量同步根目录 depth/*.webp 至 site/depth/，返回 'images/<stem>.webp' -> 'depth/<stem>.webp' 映射。"""
    SITE_DEPTH_DIR.mkdir(parents=True, exist_ok=True)
    depth_map = {}
    valid_outputs = set()
    if SRC_DEPTH_DIR.exists():
        for dp in sorted(SRC_DEPTH_DIR.glob("*.webp")):
            if not dp.is_file():
                continue
            out_path = SITE_DEPTH_DIR / dp.name
            valid_outputs.add(dp.name)
            depth_map[f"images/{dp.stem}.webp"] = f"depth/{dp.name}"
            if (not out_path.exists()) or (out_path.stat().st_mtime < dp.stat().st_mtime):
                shutil.copy2(dp, out_path)
    for existing in list(SITE_DEPTH_DIR.iterdir()):
        if existing.is_file() and existing.name not in valid_outputs:
            existing.unlink()
    return depth_map


def sync_audio_m4a() -> dict:
    """
    增量将 audio/*.mp3 转为 Apple AAC (.m4a, 32kbps stereo + faststart)。
    若根目录存在 audio-manifest.json，则优先采用其中的外链 URL（如 Cloudflare R2），
    避免把大量音频塞进静态站点部署包。
    """
    SITE_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    if AUDIO_MANIFEST_PATH.exists():
        manifest = json.loads(AUDIO_MANIFEST_PATH.read_text(encoding="utf-8"))
    base_url = manifest.get("baseUrl", "").rstrip("/")
    overrides = manifest.get("chapters", {})

    audio_map = {}
    valid_local_outputs = set()

    if SRC_AUDIO_DIR.exists():
        for mp3 in sorted(SRC_AUDIO_DIR.glob("*.mp3")):
            prefix = mp3.name.split("-", 1)[0]
            out_name = f"{mp3.stem}.m4a"

            # If external override or baseUrl is configured, point to CDN and skip local bundling
            if prefix in overrides:
                audio_map[prefix] = overrides[prefix]
                continue
            if base_url:
                audio_map[prefix] = f"{base_url}/{out_name}"
                continue

            out_path = SITE_AUDIO_DIR / out_name
            valid_local_outputs.add(out_name)
            audio_map[prefix] = f"audio/{out_name}"

            needs_build = (not out_path.exists()) or (out_path.stat().st_mtime < mp3.stat().st_mtime)
            if needs_build:
                cmd = [
                    FFMPEG, "-y", "-i", str(mp3),
                    "-c:a", "aac_at", "-b:a", "36k", "-ac", "2", "-ar", "24000",
                    "-movflags", "+faststart",
                    str(out_path),
                ]
                subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Also allow manifest-only external audio entries even if local mp3 was archived
    for ch_id, ext_url in overrides.items():
        audio_map.setdefault(ch_id, ext_url)

    # Clean stale mp3 or removed audio inside site/audio/
    for existing in list(SITE_AUDIO_DIR.iterdir()):
        if existing.is_file() and existing.name not in valid_local_outputs:
            existing.unlink()

    return audio_map


def rewrite_md_images(md: str, img_map: dict) -> str:
    def repl(m):
        alt, src = m.group(1), m.group(2).strip()
        new_src = img_map.get(src, src)
        return f"![{alt}]({new_src})"
    return re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", repl, md)


def md_to_search_plain(md: str) -> str:
    txt = re.sub(r"!\[[^\]]*\]\([^)]+\)", " ", md)
    txt = re.sub(r"\$\$[^$]+\$\$", " ", txt)
    txt = re.sub(r"[#>*_`|]", " ", txt)
    return re.sub(r"\s+", " ", txt).strip()


def dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    return sum(p.stat().st_size for p in path.rglob("*") if p.is_file())


def sync_models_glb() -> dict:
    """
    增量同步 Sculta 导出的真 3D 模型 models/*.glb 到 site/models/*.glb，
    返回 { "images/05-newton-telescope.webp": "models/newton-telescope-1672.glb", ... } 映射表。
    """
    SITE_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model_map = {}
    valid_outputs = set()
    for img_key, rel_glb in MODELS_MAP.items():
        glb_name = Path(rel_glb).name
        src_glb = SRC_MODELS_DIR / glb_name
        if not src_glb.exists():
            continue
        out_path = SITE_MODELS_DIR / glb_name
        valid_outputs.add(glb_name)
        model_map[img_key] = f"models/{glb_name}"
        if (not out_path.exists()) or (out_path.stat().st_mtime < src_glb.stat().st_mtime):
            shutil.copy2(src_glb, out_path)
    for existing in list(SITE_MODELS_DIR.iterdir()):
        if existing.is_file() and existing.name not in valid_outputs:
            existing.unlink()
    return model_map


def build():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CHAPTERS_DIR.mkdir(parents=True, exist_ok=True)

    img_map = sync_images_webp()
    depth_map = sync_depth_maps()
    model_map = sync_models_glb()
    audio_map = sync_audio_m4a()

    sources_db = {}
    sources_meta = {}
    if SOURCES_PATH.exists():
        raw_sources = json.loads(SOURCES_PATH.read_text(encoding="utf-8"))
        sources_meta = raw_sources.get("meta", {})
        sources_db = raw_sources.get("chapters", {})

    # Remove legacy monolithic book-data.js so it doesn't bloat deploys
    legacy_js = DATA_DIR / "book-data.js"
    if legacy_js.exists():
        legacy_js.unlink()

    gallery = []
    seen_gallery = set()
    search_chapters = []
    sources_index_chapters = []
    published_count = 0
    total_words = 0
    primary_count = 0
    secondary_count = 0
    evidence_count = 0
    note_count = 0
    volumes_out = []

    for vol in VOLUMES_META:
        v_copy = {k: v for k, v in vol.items() if k != "chapters"}
        v_chapters = []
        for ch in vol["chapters"]:
            ch_meta = {k: v for k, v in ch.items() if k != "file"}
            md_path = ROOT / ch["file"] if ch.get("file") else None
            if md_path and md_path.exists():
                raw_md = md_path.read_text(encoding="utf-8")
                body_md = rewrite_md_images(strip_top_headings(raw_md), img_map)
                char_count = len(re.findall(r"[\u4e00-\u9fff]", body_md))
                read_min = max(4, round(char_count / 420))

                ch_meta["published"] = True
                ch_meta["wordCount"] = char_count
                ch_meta["readMinutes"] = read_min
                if ch["id"] in audio_map:
                    ch_meta["audio"] = audio_map[ch["id"]]

                dossier = sources_db.get(ch["id"])
                dossier_plain_parts = []
                if dossier:
                    p_list = dossier.get("primary", [])
                    s_list = dossier.get("secondary", [])
                    e_list = dossier.get("evidence", [])
                    n_list = dossier.get("notes", [])
                    primary_count += len(p_list)
                    secondary_count += len(s_list)
                    evidence_count += len(e_list)
                    note_count += len(n_list)
                    ch_meta["sourceCount"] = len(p_list) + len(s_list)
                    sources_index_chapters.append({
                        "chapterId": ch["id"],
                        "volumeId": vol["id"],
                        "volumeNum": vol["num"],
                        "volumeTitle": vol["title"],
                        "chapterLabel": f"{vol['num']} · {ch['label']}" if vol["id"] != "prologue" else ch["label"],
                        "chapterTitle": ch["title"],
                        "era": ch.get("era", ""),
                        "evidence": e_list,
                        "notes": n_list,
                        "primary": p_list,
                        "secondary": s_list,
                    })
                    for item in e_list:
                        dossier_plain_parts.append(f"{item.get('metric', '')} {item.get('detail', '')}")
                    for item in n_list:
                        dossier_plain_parts.append(f"{item.get('title', '')} {item.get('text', '')}")
                    for item in p_list:
                        dossier_plain_parts.append(
                            f"{item.get('year', '')} {item.get('author', '')} {item.get('title', '')} {item.get('zhTitle', '')} {item.get('venue', '')}"
                        )
                    for item in s_list:
                        dossier_plain_parts.append(
                            f"{item.get('year', '')} {item.get('author', '')} {item.get('title', '')} {item.get('venue', '')}"
                        )

                # Write lightweight per-chapter JSON shard
                ch_payload = {
                    "id": ch["id"],
                    "title": ch["title"],
                    "markdown": body_md,
                }
                if dossier:
                    ch_payload["dossier"] = dossier
                (CHAPTERS_DIR / f"{ch['id']}.json").write_text(
                    json.dumps(ch_payload, ensure_ascii=False, separators=(",", ":")),
                    encoding="utf-8",
                )

                search_plain = md_to_search_plain(body_md)
                if dossier_plain_parts:
                    search_plain = f"{search_plain} {' '.join(dossier_plain_parts)}"
                search_chapters.append({
                    "id": ch["id"],
                    "plain": search_plain,
                })

                published_count += 1
                total_words += char_count

                # Extract gallery items (pointing to compressed .webp paths)
                for m in re.finditer(r"!\[([^\]]*)\]\(([^)]+)\)", body_md):
                    caption, rel_src = m.group(1).strip(), m.group(2).strip()
                    if rel_src not in seen_gallery:
                        seen_gallery.add(rel_src)
                        g_item = {
                            "src": rel_src,
                            "caption": caption,
                            "category": classify_image(rel_src, caption),
                            "chapterId": ch["id"],
                            "chapterLabel": f"{vol['num']} · {ch['label']}" if vol["id"] != "prologue" else ch["label"],
                            "chapterTitle": ch["title"],
                        }
                        if rel_src in depth_map:
                            g_item["depth"] = depth_map[rel_src]
                        if rel_src in model_map:
                            g_item["model3d"] = model_map[rel_src]
                        gallery.append(g_item)
            else:
                ch_meta["published"] = False
                ch_meta["wordCount"] = 0
                ch_meta["readMinutes"] = 0
            v_chapters.append(ch_meta)
        v_copy["chapters"] = v_chapters
        volumes_out.append(v_copy)

    catalog = {
        "bookTitle": "宇宙的底层代码",
        "bookSubtitle": "一部讲给大众听的物理学史评书",
        "stats": {
            "publishedChapters": published_count,
            "totalChapters": sum(len(v["chapters"]) for v in volumes_out),
            "galleryCount": len(gallery),
            "totalWords": total_words,
            "primarySourceCount": primary_count,
            "secondarySourceCount": secondary_count,
            "sourceTotalCount": primary_count + secondary_count,
            "evidenceCount": evidence_count,
            "noteCount": note_count,
            "depthCount": len(depth_map),
            "modelCount": len(model_map),
        },
        "depthMap": depth_map,
        "modelMap": model_map,
        "volumes": volumes_out,
        "gallery": gallery,
    }

    sources_index = {
        "meta": sources_meta,
        "stats": {
            "primarySourceCount": primary_count,
            "secondarySourceCount": secondary_count,
            "sourceTotalCount": primary_count + secondary_count,
            "evidenceCount": evidence_count,
            "noteCount": note_count,
        },
        "chapters": sources_index_chapters,
    }

    (DATA_DIR / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    (DATA_DIR / "sources-index.json").write_text(
        json.dumps(sources_index, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    (DATA_DIR / "search-index.json").write_text(
        json.dumps(search_chapters, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    # Bundle Size Audit
    img_mb = dir_size_bytes(SITE_IMG_DIR) / (1024 * 1024)
    aud_mb = dir_size_bytes(SITE_AUDIO_DIR) / (1024 * 1024)
    cat_kb = (DATA_DIR / "catalog.json").stat().st_size / 1024
    tot_mb = dir_size_bytes(SITE_DIR) / (1024 * 1024)
    print(f"Built modular site: {published_count} chapters, {len(gallery)} gallery items, {total_words} chars")
    print(f"Bundle audit -> catalog.json: {cat_kb:.1f} KB | images (WebP): {img_mb:.2f} MB | audio (M4A): {aud_mb:.2f} MB | TOTAL site/: {tot_mb:.2f} MB")
    if tot_mb > 9.0:
        print("WARNING: site/ exceeds 9.0 MB — consider offloading audio files via audio-manifest.json!")


if __name__ == "__main__":
    build()
