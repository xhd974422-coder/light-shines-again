# 宇宙的底层代码 · Light Shines Again

**DSH 物理学史典藏馆** —— 以评书科普之笔，串联从古希腊星海到现代物理的壮阔思想长河，配以 123 幅公版馆藏历史肖像、手稿与实验仪器图版（含 18 件 AI 2.5D 立体浮雕与首件 Sculta 纯 Rust 360° 真 3D 牛顿反射望远镜）、165 篇权威原始文献（一手文献全部挂接真实原文/DOI 直达链接）与史学参考，以及多角色有声广播剧。

- **在线典藏馆**：https://xhd974422-coder.github.io/light-shines-again/
- **当前进度**：序幕 + 第一至第六卷全部完结（共 25 回，超 14 万字，距全书大结局仅余尾声第七卷第 25 回）

## 目录结构

- `00-*.md` ~ `14-*.md`、`OUTLINE.md`：全书书稿与总纲
- `images/`：高清公版馆藏原图
- `audio/`：有声广播剧母带与音效素材
- `build_site.py`：静态展馆构建脚本（分片 JSON + WebP 图版 + AAC 音频压缩）
- `serve_local.py`：支持 HTTP 206 Range 音频拖动的本地预览服务
- `site/`：静态网页发布成品（通过 GitHub Actions 自动部署至 GitHub Pages）
