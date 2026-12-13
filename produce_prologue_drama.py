#!/usr/bin/env python3
"""
《宇宙的底层代码》序幕 · 纪录片广播剧级有声演播制作引擎
特性：
  1. 恢弘沧桑旁白（3档动态情绪：沧桑缓叙 / 沉思低吟 / 激昂顿挫）+ 广播级温暖胸腔均衡器
  2. 多角色独立音色（色雷斯女仆、泰勒斯、叙拉古国王、阿基米德青年/豪言/老年三态）
  3. 精准电影级拟音（真实海浪、呼啸寒风、石井坠落回声、浴池水花、木轴嘎吱、利剑出鞘）
  4. 克制局部史诗大提琴低音托底（绝非全程BGM，仅在历史转折点短时托举）
  5. 导演级呼吸停顿与立体声声场 + -16 LUFS 广播响度母带
"""
import asyncio
import hashlib
import os
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy import signal
import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent
AUDIO_DIR = ROOT / "audio"
SFX_DIR = AUDIO_DIR / "sfx"
CACHE_DIR = AUDIO_DIR / "cache_drama_00"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100

# ---------- Voice Cast & Acoustic Profiles ----------
VOICES = {
    # 主旁白：更沧桑、低沉、带电影纪录片顿挫
    "narrator_title":   {"voice": "zh-CN-YunjianNeural", "rate": "-16%", "pitch": "-11Hz", "vol": "+4%",  "eq": "narrator_hall", "pan": 0.0},
    "narrator_solemn":  {"voice": "zh-CN-YunjianNeural", "rate": "-12%", "pitch": "-10Hz", "vol": "+0%",  "eq": "narrator",      "pan": 0.0},
    "narrator_slow":    {"voice": "zh-CN-YunjianNeural", "rate": "-17%", "pitch": "-12Hz", "vol": "-4%",  "eq": "narrator",      "pan": 0.0},
    "narrator_passion": {"voice": "zh-CN-YunjianNeural", "rate": "-2%",  "pitch": "-5Hz",  "vol": "+16%", "eq": "narrator_epic", "pan": 0.0},

    # 独立角色声线
    "maid":             {"voice": "zh-CN-XiaoyiNeural",  "rate": "+3%",  "pitch": "+4Hz",  "vol": "+2%",  "eq": "outdoor",       "pan": -0.22},
    "thales":           {"voice": "zh-CN-YunyangNeural", "rate": "-17%", "pitch": "-15Hz", "vol": "-2%",  "eq": "old_sage",      "pan": 0.18},
    "king":             {"voice": "zh-CN-YunyangNeural", "rate": "-3%",  "pitch": "-3Hz",  "vol": "+12%", "eq": "palace",        "pan": -0.18},
    "archimedes_joy":   {"voice": "zh-CN-YunxiNeural",   "rate": "+10%", "pitch": "+3Hz",  "vol": "+16%", "eq": "street_echo",   "pan": 0.16},
    "archimedes_bold":  {"voice": "zh-CN-YunxiNeural",   "rate": "-8%",  "pitch": "-6Hz",  "vol": "+14%", "eq": "palace",        "pan": 0.14},
    "archimedes_old":   {"voice": "zh-CN-YunxiNeural",   "rate": "-23%", "pitch": "-14Hz", "vol": "-4%",  "eq": "old_sage",      "pan": 0.12},
}

# ---------- Directed Script for Prologue (00-序幕-仰望星空) ----------
# Tuple format: (role, text, pause_after_sec, sfx_cue_or_None)
# sfx_cue dict: {"type": ..., "offset": sec_from_clip_start, "dur": sec, "gain": linear}
SCRIPT = [
    # === 开篇：爱琴海夏夜与掉进枯井的泰勒斯 ===
    ("narrator_title",  "宇宙的底层代码。", 1.0,
        {"type": "aegean_night", "offset": -1.4, "dur": 16.0, "gain": 0.17}),
    ("narrator_title",  "序幕：仰望星空——在物理还叫哲学的年代。", 1.4, None),

    ("narrator_solemn", "公元前六世纪的一个夏夜，爱琴海东岸的米利都城，已经睡熟了。海风从港口吹进来，带着咸湿的潮气，和橄榄油的香味。", 0.85, None),
    ("narrator_solemn", "城外的小路上，有个白胡子老头背着手往前走。他没看路，脖子一直仰着，两只眼睛，死死盯着头顶那片亮得发白的星空。", 0.65, None),
    ("narrator_slow",   "走着走着，脚下一空——", 0.45,
        {"type": "well_fall", "offset": 1.45, "dur": 2.2, "gain": 0.62}),
    ("narrator_solemn", "扑通一声，整个人结结实实栽进了路边一口枯井里。", 1.05, None),

    ("narrator_solemn", "动静惊动了旁边一位出来打水的色雷斯女仆。她提着灯凑到井口往下一照，见是个满脸灰土的老先生，忍不住噗嗤乐了：", 0.35, None),
    ("maid",            "您连脚底下的坑都看不清，还整天琢磨天上的事干嘛？", 0.95, None),

    ("narrator_solemn", "这老头叫泰勒斯。掉进井里的丑事，后来被柏拉图写进了书里，成了古希腊流传最广的笑话。", 0.8, None),
    ("narrator_solemn", "可米利都城里真正认得他的人，没人敢笑话他。有一年冬天，泰勒斯夜观天象，结合历年的气候规律，断定来年夏天的橄榄必是大丰收。趁着寒冬腊月没人当回事，他悄悄凑了一笔小钱，把米利都和附近希俄斯岛上所有的榨油机全给包租了下来。", 0.55, None),
    ("narrator_solemn", "到了来年收获季，橄榄多得烂在树下，庄园主们抢破头来租机器，泰勒斯坐地起价，一季就赚得盆满钵满。他把钱往桌上一摊，淡然一笑：", 0.45, None),
    ("thales",          "搞学问的人若想发财，其实不难；只是这天下，还有比赚钱更有意思的事。", 1.05, None),

    ("narrator_slow",   "什么事，比赚钱更有意思？", 1.0, None),
    ("narrator_solemn", "在泰勒斯之前，人活在世上，心里是没底的。天上炸雷，那是宙斯发了火；海上掀翻商船，那是波塞冬拿三叉戟搅了水；太阳每天东升西落，那是阿波罗赶着黄金马车巡天。世间万物背后都蹲着脾气古怪的神明，人除了宰牛杀羊求神保佑，什么也做不了。", 0.75, None),
    ("narrator_solemn", "泰勒斯偏偏起了疑心。他看着海水蒸发成云，云化作雨落回大地，雨水滋养出橄榄树和麦穗，冬天又会冻成坚硬的冰块。他于是说了一句听起来有些朴拙、实则石破天惊的话：", 0.45, None),
    ("thales",          "万物，都是由水生成的。", 0.95, None),

    ("narrator_solemn", "今天随便拉一个小学生来，都能指出这话不对。可咱们得把尺子放回两千六百年前去量。泰勒斯真正了不起的，根本不是那个水字，而是他头一回，把神明请出了门外。他不再问，今天是哪位神仙不高兴了；而是改问，这大千世界变来变去，底子里头，是不是藏着同一样不变的东西？", 0.70,
        {"type": "epic_swell", "offset": 14.5, "dur": 14.5, "gain": 0.25}),
    ("narrator_passion", "这一问，问出了两千五百年物理学的根！", 1.25, None),

    ("narrator_passion", "往后这漫长岁月里，物理学换过无数副面孔：从天上的行星轨道，讲到蒸汽机里的锅炉，再讲到看不见的电磁波、弯曲的时空、捉摸不定的微观粒子。听起来五花八门，其实说书人手里的醒木一拍，底下的主线就一根——人总不甘心只看个热闹，总想把表面上毫不相干的万事万物，归拢到同一套规矩底下。", 0.65, None),
    ("narrator_solemn", "而每当旧规矩圆不上了，天边飘来几朵解释不通的疑云，就总有几个不信邪的人站出来，把旧房子拆了重盖。", 0.85, None),
    ("narrator_slow",   "咱们这部书，就从米利都这口枯井旁边讲起。", 1.7, None),

    # === 第一节：远看一片金，近看一粒沙 ===
    ("narrator_title",  "远看一片金，近看一粒沙。", 1.1,
        {"type": "shore_waves", "offset": 0.2, "dur": 13.0, "gain": 0.16}),
    ("narrator_solemn", "泰勒斯推开那扇门之后，古希腊的海岸线上很快冒出一群爱较真的人。有人说万物的底子是火，有人说是气，有人干脆说，宇宙的本质是数。", 0.7, None),
    ("narrator_solemn", "又过了一百多年，爱琴海北岸的阿布德拉城里，出了个总爱笑呵呵的老头，名叫德谟克利特。", 0.65, None),
    ("narrator_solemn", "德谟克利特常在海边散步。他远远望着漫长的海岸线，那是一片平滑、连绵的金色沙滩；可等他走近了，蹲下身抓起一把摊在掌心里，那片连绵的金色不见了，只剩下一粒一粒彼此分明、再也揉不到一块儿去的细沙。", 0.85, None),
    ("narrator_slow",   "他心里忽地一动：眼前的石头、木头、铁块，甚至流淌的水和吹过脸颊的风，摸上去都是严严实实连成一片的，会不会只是因为咱们的眼睛太拙，离得太远？", 0.85, None),
    ("narrator_solemn", "他顺着这个念头往下推。假设手里有一块奶酪，拿刀从中间切开，留下一半；再切开，再留下一半。这么一直切下去，有没有个头？如果永远没有尽头，切到最后岂不是什么都没剩下？可无数个什么都没有拼在一处，无论如何也变不出一块实实在在的奶酪。既然如此，切到某个极微小的地步，刀刃必然会碰上一颗硬邦邦、再也切不动的小颗粒。", 0.75, None),
    ("narrator_solemn", "德谟克利特给它起了个希腊名字，叫阿托莫斯，照字面翻过来，就是不可再切的东西。两千多年后，咱们把它译成了原子。在他的想象里，宇宙空荡荡的，里头只漂浮着数不清的原子和它们之间的虚空，原子彼此碰撞、钩连、散开，便聚成了山川草木、飞鸟走兽，也聚成了人的喜怒哀乐。", 0.8, None),
    ("narrator_passion", "只靠一双眼睛和一颗头脑，没用任何显微镜，也没做过一次化学实验，两千四百年前的德谟克利特，竟然隐约摸到了现代物质结构的门环。", 1.7, None),

    # === 第二节：雅典林荫道上的两千年阴影 ===
    ("narrator_title",  "雅典林荫道上的两千年阴影。", 1.1, None),
    ("narrator_solemn", "按理说，开局如此惊艳，古希腊人顺着这条路往下走，说不定早就能推开近代科学的大门。可历史偏偏拐了个大弯，这一绕，就是将近两千年。", 0.85, None),
    ("narrator_slow",   "挡在路口的那座大山，名叫亚里士多德。", 1.0, None),
    ("narrator_solemn", "后世写科普，常常喜欢把亚里士多德当成靶子来打，仿佛这位古希腊先哲一辈子净说胡话：说什么重的石头比轻的落得快，说什么车子不推就不走，最后活该被伽利略狠狠教训。其实真要这么想，反倒小瞧了历史，也小瞧了人类走出常识的艰难。", 0.75, None),
    ("narrator_solemn", "亚里士多德在雅典城外的吕克昂学园讲学时，喜欢带着学生在林荫道上边走边谈。他是个极勤勉的观察家，解剖过几百种海洋生物，整理过一百多个城邦的宪法，上至天文星象，下至逻辑修辞，几乎把当时人类能想到的所有学问都收进了自己的体系里。", 0.7, None),
    ("narrator_slow",   "更要命的是，他的物理学，听起来实在太合情理了。", 0.8, None),
    ("narrator_solemn", "您闭上眼想一想：随手捡一块鹅卵石和一根鸟毛，举到齐肩高同时松手，谁先落地？鹅卵石啪嗒一声砸在泥土里，鸟毛还在半空中晃悠。再看大路上拉货的木板车，车夫憋红了脸使劲推，车轮子才肯往前滚；车夫手一松，擦地没两步，车子就稳稳停住了。", 0.65, None),
    ("narrator_solemn", "亚里士多德把这些天天发生在眼皮底下的事，总结成了几条铁律：重物天生落得快；物体要保持运动，背后就必须一直有力推着它。", 0.8, None),
    ("narrator_solemn", "接着他抬起头，望向雅典澄澈的夜空。地上的东西多让人操心啊：花开了会谢，人壮了会老，石头扔出去终究要停在泥地里，处处都是残缺、朽坏和折腾。可天上的月亮和星星呢？几代人看过去，它们不紧不慢、不偏不倚，永远画着最完美的圆圈，从不见它们疲倦，也从不见它们停下。", 0.75, None),
    ("narrator_solemn", "亚里士多德于是大笔一挥，把宇宙划成了上下两界。月亮以下的世界，由土、水、气、火四元素构成，万物各自奔赴自己的天然位置：石头含土重，所以拼命往地心坠；火苗性轻，所以拼命往天上蹿。月亮以上的天界，则由一种人间没有的纯净物质以太构成，天生高贵，只配做永恒的圆周运动。", 0.75, None),
    ("narrator_solemn", "这套说法严丝合缝，既有高雅的哲学体面，又和贩夫走卒每天亲眼所见的经验丝丝入扣。后来中世纪的欧洲教会又把亚里士多德奉为权威，与神学教义编织在了一起。", 0.65,
        {"type": "cold_wind", "offset": 4.5, "dur": 10.5, "gain": 0.14}),
    ("narrator_passion", "于是，天上地下两套规矩，成了笼罩西方世界近两千年的厚重幕布！后来的人想掀开它，难的不是推翻某个老古董的书本，而是要和自己眼睛看到的常识，硬碰硬。", 1.7, None),

    # === 第三节：叙拉古的沙盘与浴缸 ===
    ("narrator_title",  "叙拉古的沙盘与浴缸。", 1.1, None),
    ("narrator_solemn", "不过，就在亚里士多德去世后不过三十多年，地中海西西里岛东南角的叙拉古城里，出了一位跟雅典哲学家们完全不对付的怪才。", 0.65, None),
    ("narrator_slow",   "他叫阿基米德。", 0.9, None),
    ("narrator_solemn", "那时候的希腊士大夫们普遍瞧不起动手干活，觉得拿尺子量、拿秤砣称，那是工匠和奴隶的勾当，高贵的哲人只该清谈思辨。阿基米德偏不吃这一套。他既是古代世界最顶尖的数学家，又是个满手木屑和机油的发明狂人，平生最痛快的事，就是拿严密的数学去算计实实在在的木头、水流和铁块。", 0.75, None),
    ("narrator_solemn", "叙拉古的国王亥厄洛二世是他的亲戚兼老友。有一回，国王把称好分量的纯金交给金匠，命他打一顶献给神庙的金王冠。王冠送回来时，分量一丝不差，雕工也美轮美奂，可国王心里却犯了嘀咕：坊间风传，那金匠手脚不干净，暗中克扣了一部分黄金，掺了等重的白银进去。", 0.65, None),
    ("narrator_solemn", "这事棘手得很：王冠是祭神的圣物，砸不得也熔不得，怎么验真假？国王把难题丢给了阿基米德。", 0.8, None),
    ("narrator_solemn", "阿基米德苦思冥想了好几天，茶饭不思。直到一天傍晚，他去城里的公共浴池泡澡，一脚迈进蓄满温水的石池子里，池水顺着池沿哗啦啦漫了一地。", 0.4,
        {"type": "bath_splash", "offset": 6.5, "dur": 4.2, "gain": 0.42}),
    ("narrator_solemn", "他浑身浸在水中，忽然觉得四肢轻飘飘的，那一瞬间，脑子里像劈过一道闪电。", 0.7, None),
    ("narrator_solemn", "金和银虽然一样重，可金子致密，块头小；白银疏松，块头大。同样是一斤，把银块按进满盆水里，挤出来的水一定比金块多；它在水里受到的托举力，也就比金块大。只要把王冠和等重的纯金分别浸入水中，比一比溢出的水量，金匠做没做手脚，立马现出原形！", 0.65, None),
    ("narrator_solemn", "据说老头儿当时欢喜得失了态，顾不上穿衣服，光着身子从浴池里蹦出来，顺着叙拉古的石板街一路往家狂奔，嘴里反复喊着那句流传了两千年的希腊词：", 0.3, None),
    ("archimedes_joy",  "尤里卡！我找到了！", 1.1, None),

    ("narrator_solemn", "这一趟澡没白泡。阿基米德后来坐回书桌前，把那一瞬间的顿悟写成了严密的数学命题，收进《论浮体》一书里。这就是物理学史上最早一批被精确量化的定律之一，阿基米德原理，也就是浮力定律：浸在液体里的物体，受到向上的浮力，大小恰好等于它排开那部分液体的重量。", 0.85, None),
    ("narrator_solemn", "还有一回，阿基米德在给国王的信里，写下了一句流传两千年的豪言：", 0.4, None),
    ("archimedes_bold", "只要给我一个支点，我就能撬动整个地球！", 1.05, None),

    ("narrator_solemn", "国王读罢哈哈大笑，以为他在吹牛，便指着港口里一艘刚造好的巨型三桅战舰说：", 0.35, None),
    ("king",            "地球离得太远，你先把这艘船拉上岸给我瞧瞧！", 0.8, None),

    ("narrator_solemn", "那艘船满载着货物和船员，平日里要几百个壮汉喊着号子才能拖上沙滩。阿基米德没多辩解，只命工匠在岸边架起一套精密的复合滑轮与杠杆机关，把末端一根细绳系好，递到国王手里。", 0.6, None),
    ("narrator_solemn", "国王半信半疑地轻轻一摇手柄，只听木轴嘎吱作响，那座小山似的庞然大物竟然缓缓离开水面，平平稳稳地滑上了沙滩。", 0.75,
        {"type": "wood_creak", "offset": 2.4, "dur": 4.8, "gain": 0.40}),
    ("narrator_slow",   "满港口的围观者，鸦雀无声。", 1.05, None),

    ("narrator_solemn", "背后藏着的，正是杠杆原理：动力乘以动力臂，等于阻力乘以阻力臂。你想用一两力气撬起千斤重物，没问题，只要把你这头的力臂拉长到一万倍，手多走一万倍的路就行。省了力，就得费距离，天底下没有白占的便宜。冥冥之中，这已经隐隐透出两千年后能量守恒的影子。", 0.85, None),
    ("narrator_solemn", "值得一提的是，差不多在同一段岁月里，遥远东方的华夏大地上，也亮起过几盏清亮的灯火。战国时期的墨子和他的弟子们，在简帛写就的《墨经》里，同样参透了杠杆平衡的门道，还记录了精妙的小孔成像实验，清清楚楚地道破了：景到，在午有端，与景长，说在端——光是沿直线传播的。一千多年后的北宋，沈括在《梦溪笔谈》里细细记下了指南针常微偏东，不全南也的磁偏角现象，比欧洲航海家早了整整四个世纪。", 0.85, None),
    ("narrator_slow",   "只是在那个时代，无论是东方的格物经验，还是阿基米德的天才孤光，终究没能汇成席卷时代的洪流。", 1.15, None),

    # === 叙拉古城破与阿基米德之死 ===
    ("narrator_solemn", "公元前二百一十二年，罗马大军苦攻叙拉古两年，终于趁城中庆典松懈之际破城而入。罗马主帅马塞卢斯敬重阿基米德的才名，曾三令五申不得伤他性命。", 0.65, None),
    ("narrator_solemn", "可城破那天，一名杀红了眼的罗马士兵闯进一处院落时，七十五岁的阿基米德正蹲在地上，用木棍在沙盘上专心致志地画着几何圆弧。士兵喝令他起身去见主帅，老人连头也没抬，只是皱着眉，摆了摆手：", 0.55, None),
    ("archimedes_old",  "别踩坏我的圆。", 0.75,
        {"type": "sword_draw", "offset": 1.65, "dur": 1.5, "gain": 0.52}),
    ("narrator_passion", "利剑出鞘，血光溅在了沙盘上。", 1.45, None),
    ("narrator_slow",   "古代世界最接近现代物理学的那颗头脑，就此熄灭在海风里。", 1.8, None),

    # === 本回物理家底 ===
    ("narrator_title",  "本回物理家底。", 0.9, None),
    ("narrator_solemn", "第一，自然哲学的起点，泰勒斯：告别神明意志，首次尝试用自然本身去寻找万物的统一本原。", 0.6, None),
    ("narrator_solemn", "第二，原子论猜想，德谟克利特：提出物质由不可再分的微小颗粒，也就是原子，与虚空构成。", 0.6, None),
    ("narrator_solemn", "第三，阿基米德原理，浮力定律：物体在流体中所受向上的浮力，等于其排开流体的重力。", 0.6, None),
    ("narrator_solemn", "第四，杠杆原理，阿基米德：动力乘以动力臂，等于阻力乘以阻力臂，揭示省力必费距离的定量关系。", 0.6, None),
    ("narrator_solemn", "第五，光的直线传播，墨经与欧几里得：人类对光学规律的早期精确总结。", 1.6, None),

    # === 尾声：千年的长夜与松动的基石 ===
    ("narrator_title",  "尾声：千年的长夜与松动的基石。", 1.2, None),
    ("narrator_solemn", "阿基米德死后，欧洲滑入了漫长的中世纪。亚里士多德的天地二分法，连同后来亚历山大港天文学家托勒密算出来的地心说，被牢牢砌进了时代的基石里。人们深信地球稳居宇宙正中，日月星辰镶嵌在一层层透明的水晶天球上，匀速、完美地绕着我们旋转。", 0.75, None),
    ("narrator_solemn", "日子一百年一百年地过去，原本安分守己的天空，渐渐露出了破绽。随着观测仪器越来越精细，天文学家们惊愕地发现，火星、木星在夜空里根本不老实：走着走着，它们居然会停下来往回倒退一阵子，再重新往前走。", 0.65, None),
    ("narrator_solemn", "为了保住地球居中和完美圆周这两块金字招牌，学者们只好在大圆上套小圆，小圆上再套小小圆。补丁摞着补丁，到了文艺复兴前夜，这套天球模型已经堆叠了七八十个圈套，算一次行星位置繁琐得让人头皮发麻，可算出来的结果，还是常常和天上的真星星对不上号。", 0.75, None),
    ("narrator_slow",   "这座修修补补了一千多年的老房子，房梁，已经开始咯吱作响了。", 1.2, None),

    ("narrator_slow",   "公元一五四三年五月二十四日，波兰北部小城弗龙堡的一间病室里，一位七十岁的老教士躺在榻上，气息游丝。", 0.7,
        {"type": "cold_wind", "offset": -0.6, "dur": 17.0, "gain": 0.16}),
    ("narrator_solemn", "朋友匆匆赶来，把一本墨香未干、刚从纽伦堡印刷厂送来的书，轻轻放进他冰凉的手掌里。老人的眼睛早已模糊，颤巍巍地用手指摩挲过书皮，没来得及翻开一页，便合上了眼。", 1.05, None),
    ("narrator_slow",   "这本书名叫《天体运行论》，作者名叫，尼古拉·哥白尼。", 1.15,
        {"type": "epic_finale", "offset": 3.5, "dur": 21.0, "gain": 0.24}),
    ("narrator_passion", "谁也没想到，老人临终前轻轻递出的这本书，将在随后的一百五十年里，惹出几场惊天动地的风暴！一个戴着金属假鼻子的丹麦贵族，一个穷困潦倒的德国数学家，一个脾气火爆的意大利教授，还有一个在瘟疫中闭门不出的英国青年，将依次接过接力棒，亲手砸碎悬在人类头顶两千年的水晶天球！", 1.25, None),
    ("narrator_solemn", "欲知哥白尼究竟在书里写了什么惊世骇俗的秘密，咱们第一卷，第一回，细细道来。", 1.8, None),
]


# ---------- Audio Utilities ----------
def decode_to_stereo_f32(path: Path, af_filter: str = None) -> np.ndarray:
    cmd = [FFMPEG, "-y", "-i", str(path)]
    if af_filter:
        cmd += ["-af", af_filter]
    cmd += ["-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", str(SR), "pipe:1"]
    raw = subprocess.check_output(cmd, stderr=subprocess.DEVNULL)
    arr = np.frombuffer(raw, dtype=np.float32)
    return arr.reshape(-1, 2).copy()


def trim_silence(stereo: np.ndarray, thresh: float = 0.004, pad_sec: float = 0.04) -> np.ndarray:
    mag = np.max(np.abs(stereo), axis=1)
    idx = np.where(mag > thresh)[0]
    if len(idx) == 0:
        return stereo
    pad = int(pad_sec * SR)
    start = max(0, idx[0] - pad)
    end = min(len(stereo), idx[-1] + pad)
    out = stereo[start:end].copy()
    # Gentle 12ms micro-fade to avoid clicks
    f = min(int(0.012 * SR), len(out) // 4)
    if f > 0:
        out[:f] *= np.linspace(0, 1, f, dtype=np.float32)[:, None]
        out[-f:] *= np.linspace(1, 0, f, dtype=np.float32)[:, None]
    return out


def apply_pan(stereo: np.ndarray, pan: float) -> np.ndarray:
    if abs(pan) < 0.01:
        return stereo
    # Equal-power pan (-1 left .. +1 right)
    mono = stereo.mean(axis=1)
    ang = (pan + 1.0) * np.pi / 4.0
    out = np.zeros_like(stereo)
    out[:, 0] = mono * np.cos(ang)
    out[:, 1] = mono * np.sin(ang)
    return out


def eq_filter_for(eq_name: str) -> str:
    # Broadcast EQ & subtle room reflections for weathered documentary voice
    if eq_name == "narrator":
        return (
            "highpass=f=60,"
            "equalizer=f=115:width_type=o:width=1.2:g=4.5,"
            "equalizer=f=240:width_type=o:width=1.1:g=1.8,"
            "equalizer=f=3200:width_type=o:width=1.4:g=-2.0,"
            "equalizer=f=7500:width_type=o:width=1.2:g=1.2,"
            "aecho=0.88:0.82:22:0.08,"
            "acompressor=threshold=-18dB:ratio=2.4:attack=12:release=140:makeup=1.5"
        )
    if eq_name == "narrator_epic":
        return (
            "highpass=f=55,"
            "equalizer=f=110:width_type=o:width=1.2:g=5.0,"
            "equalizer=f=260:width_type=o:width=1.0:g=2.2,"
            "equalizer=f=2600:width_type=o:width=1.3:g=1.0,"
            "aecho=0.85:0.80:32|58:0.12|0.06,"
            "acompressor=threshold=-16dB:ratio=2.6:attack=8:release=120:makeup=2.0"
        )
    if eq_name == "narrator_hall":
        return (
            "highpass=f=55,"
            "equalizer=f=115:width_type=o:width=1.2:g=5.0,"
            "equalizer=f=3200:width_type=o:width=1.4:g=-1.5,"
            "aecho=0.82:0.78:45|90:0.18|0.09"
        )
    if eq_name == "old_sage":
        return (
            "highpass=f=75,"
            "equalizer=f=145:width_type=o:width=1.2:g=3.5,"
            "equalizer=f=3800:width_type=o:width=1.5:g=-3.5,"
            "aecho=0.88:0.82:28:0.10"
        )
    if eq_name == "palace":
        return (
            "highpass=f=70,"
            "equalizer=f=160:width_type=o:width=1.2:g=2.5,"
            "aecho=0.82:0.78:38|76:0.20|0.10"
        )
    if eq_name == "street_echo":
        return (
            "highpass=f=90,"
            "aecho=0.80:0.72:55|115:0.25|0.12"
        )
    if eq_name == "outdoor":
        return "highpass=f=110,aecho=0.90:0.85:18:0.06"
    return "anull"


# ---------- Foley & Sparse Orchestral Swell Library ----------
def fade_envelope(n: int, fade_in: float, fade_out: float) -> np.ndarray:
    env = np.ones(n, dtype=np.float32)
    fi = min(int(fade_in * SR), n // 2)
    fo = min(int(fade_out * SR), n // 2)
    if fi > 0:
        env[:fi] = np.linspace(0, 1, fi, dtype=np.float32) ** 1.4
    if fo > 0:
        env[-fo:] = np.linspace(1, 0, fo, dtype=np.float32) ** 1.4
    return env[:, None]


def load_real_sfx(filename: str, dur: float, start_sec: float = 0.0, af: str = None, fi: float = 1.2, fo: float = 1.8) -> np.ndarray:
    p = SFX_DIR / filename
    cmd = [FFMPEG, "-y", "-ss", str(start_sec), "-t", str(dur), "-i", str(p)]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", str(SR), "pipe:1"]
    raw = subprocess.check_output(cmd, stderr=subprocess.DEVNULL)
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    if len(arr) > 0:
        mx = np.max(np.abs(arr)) + 1e-6
        arr = (arr / mx) * fade_envelope(len(arr), fi, fo)
    return arr


def synth_well_fall(dur: float = 2.1) -> np.ndarray:
    """Dry stone well fall: brief slip/whoosh -> deep thud -> stone rattle -> hollow well echo."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(42)
    out = np.zeros(n, dtype=np.float32)

    # 1. Quick downward air whoosh (0.00 - 0.35s)
    w_len = int(0.38 * SR)
    noise = rng.standard_normal(w_len).astype(np.float32)
    b, a = signal.butter(2, [280 / (SR / 2), 950 / (SR / 2)], btype="band")
    whoosh = signal.lfilter(b, a, noise) * np.sin(np.linspace(0, np.pi, w_len)) ** 1.5
    out[:w_len] += 0.25 * whoosh

    # 2. Heavy dull impact thud at 0.34s (low-end body + damped stone resonance)
    i0 = int(0.34 * SR)
    td = np.arange(n - i0, dtype=np.float32) / SR
    freq_sweep = 115.0 * np.exp(-td * 14.0) + 46.0
    phase = 2 * np.pi * np.cumsum(freq_sweep) / SR
    thud = np.sin(phase) * np.exp(-td * 7.5)
    # Dirt/pebble burst right at impact
    pebble_n = rng.standard_normal(len(td)).astype(np.float32)
    bp, ap = signal.butter(2, [400 / (SR / 2), 2400 / (SR / 2)], btype="band")
    pebbles = signal.lfilter(bp, ap, pebble_n) * np.exp(-td * 9.0) * 0.45
    # Secondary small pebble clicks bouncing down
    for dt_click, amp in [(0.16, 0.22), (0.31, 0.14), (0.48, 0.09)]:
        c0 = int(dt_click * SR)
        if c0 < len(td) - 400:
            tc = np.arange(400, dtype=np.float32) / SR
            pebbles[c0:c0 + 400] += amp * rng.standard_normal(400) * np.exp(-tc * 65.0)
    out[i0:] += 0.95 * thud + pebbles

    # 3. Hollow stone-well cylindrical echo (resonant comb + lowpass decay)
    echo = np.zeros(n, dtype=np.float32)
    for delay_s, gain in [(0.065, 0.38), (0.145, 0.25), (0.24, 0.16), (0.35, 0.09)]:
        d = int(delay_s * SR)
        echo[d:] += gain * out[:-d]
    bl, al = signal.butter(2, 1100 / (SR / 2), btype="low")
    out = out + signal.lfilter(bl, al, echo)
    out = out / (np.max(np.abs(out)) + 1e-6)

    stereo = np.stack([out, np.roll(out, int(0.008 * SR))], axis=1)
    return stereo * fade_envelope(n, 0.02, 0.35)


def synth_sword_draw(dur: float = 1.5) -> np.ndarray:
    """Crisp metallic steel sword unsheathing: resonant upward scrape + high steel harmonic ring."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(212)

    # Metallic steel scrape (filtered noise + upward formant sweep over 0.38s)
    scrape_env = np.exp(-((t - 0.18) ** 2) / (2 * 0.10 ** 2))
    raw_n = rng.standard_normal(n).astype(np.float32)
    b1, a1 = signal.butter(3, [2600 / (SR / 2), 8500 / (SR / 2)], btype="band")
    scrape = signal.lfilter(b1, a1, raw_n) * scrape_env * 0.55

    # Inharmonic tempered steel blade modal rings ("shiiing")
    ring = np.zeros(n, dtype=np.float32)
    ring_env = np.where(t > 0.08, np.exp(-(t - 0.08) * 3.8), np.maximum(0, t / 0.08))
    partials = [(2180.0, 0.28, 3.2), (3470.0, 0.35, 3.6), (4890.0, 0.25, 4.4), (6710.0, 0.18, 5.5), (8420.0, 0.10, 7.0)]
    for f0, amp, dec in partials:
        # Slight upward pitch bend during draw
        f_inst = f0 * (0.94 + 0.06 * np.minimum(1.0, t / 0.26))
        ph = 2 * np.pi * np.cumsum(f_inst) / SR
        ring += amp * np.sin(ph) * np.exp(-np.maximum(0, t - 0.06) * dec)
    ring *= ring_env

    sig = scrape + ring * 0.85
    sig = sig / (np.max(np.abs(sig)) + 1e-6)
    stereo = np.stack([sig * 0.92, np.roll(sig, int(0.004 * SR)) * 1.0], axis=1)
    return stereo * fade_envelope(n, 0.015, 0.35)


def synth_epic_cello_swell(dur: float = 12.0, finale: bool = False) -> np.ndarray:
    """Warm, solemn cinematic cello/contrabass open-fifth drone swell (D2-A2-D3-F3/A3), lowpass sculpted."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    # Rich detuned string ensemble (sawtooth approximation via harmonics, gentle vibrato)
    notes = [73.42, 110.0, 146.83, 220.0]  # D2, A2, D3, A3
    if finale:
        notes += [174.61, 293.66]  # add F3, D4 for grand tragic-epic lift
    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    for idx, f0 in enumerate(notes):
        vib = 1.0 + 0.0028 * np.sin(2 * np.pi * (4.6 + 0.3 * idx) * t + idx)
        for detune, ch_l, ch_r in [(-0.0035, 0.85, 0.45), (0.0, 0.7, 0.7), (0.0035, 0.45, 0.85)]:
            ph = 2 * np.pi * np.cumsum(f0 * (1.0 + detune) * vib) / SR
            # Warm bowed-string harmonic blend (1st..6th harmonics)
            wave = (
                1.00 * np.sin(ph)
                + 0.48 * np.sin(2 * ph)
                + 0.25 * np.sin(3 * ph)
                + 0.14 * np.sin(4 * ph)
                + 0.07 * np.sin(5 * ph)
            )
            w_scale = 1.0 / (1.0 + 0.22 * idx)
            left += w_scale * ch_l * wave
            right += w_scale * ch_r * wave

    # Sculpt warmth with 680Hz low-pass so strings sit smoothly UNDER narrator voice
    bl, al = signal.butter(3, (780 if finale else 620) / (SR / 2), btype="low")
    left = signal.lfilter(bl, al, left)
    right = signal.lfilter(bl, al, right)
    stereo = np.stack([left, right], axis=1)
    stereo /= (np.max(np.abs(stereo)) + 1e-6)
    return stereo * fade_envelope(n, 2.8 if finale else 2.2, 3.6 if finale else 3.0)


def build_sfx(cue: dict) -> np.ndarray:
    kind = cue["type"]
    dur = cue["dur"]
    if kind == "aegean_night":
        waves = load_real_sfx("sea_waves.wav", dur, start_sec=2.0, af="lowpass=f=1500", fi=1.6, fo=3.4)
        wind = load_real_sfx("wind_howling.ogg", dur, start_sec=4.0, af="lowpass=f=700", fi=1.8, fo=3.4)
        m = min(len(waves), len(wind))
        return 0.80 * waves[:m] + 0.22 * wind[:m]
    if kind == "shore_waves":
        return load_real_sfx("sea_waves.wav", dur, start_sec=8.0, af="lowpass=f=2200", fi=1.8, fo=2.8)
    if kind == "cold_wind":
        return load_real_sfx("wind_howling.ogg", dur, start_sec=10.0, af="lowpass=f=1500", fi=2.0, fo=3.2)
    if kind == "bath_splash":
        return load_real_sfx("bath_splash.ogg", dur, start_sec=1.2, af="highpass=f=120,lowpass=f=4500", fi=0.25, fo=1.0)
    if kind == "wood_creak":
        return load_real_sfx("wood_creak.ogg", dur, start_sec=0.0, af="highpass=f=90,lowpass=f=3200", fi=0.2, fo=0.8)
    if kind == "well_fall":
        return synth_well_fall(dur)
    if kind == "sword_draw":
        return synth_sword_draw(dur)
    if kind == "epic_swell":
        return synth_epic_cello_swell(dur, finale=False)
    if kind == "epic_finale":
        return synth_epic_cello_swell(dur, finale=True)
    return np.zeros((int(dur * SR), 2), dtype=np.float32)


async def synth_line(role: str, text: str) -> Path:
    cfg = VOICES[role]
    key = hashlib.md5(f"{role}|{cfg['voice']}|{cfg['rate']}|{cfg['pitch']}|{cfg['vol']}|{text}".encode()).hexdigest()[:14]
    out_mp3 = CACHE_DIR / f"{key}_{role}.mp3"
    if not out_mp3.exists() or out_mp3.stat().st_size < 1000:
        comm = edge_tts.Communicate(text, cfg["voice"], rate=cfg["rate"], pitch=cfg["pitch"], volume=cfg["vol"])
        await comm.save(str(out_mp3))
    return out_mp3


async def produce(pilot: bool = False):
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    items = SCRIPT[:18] if pilot else SCRIPT
    print(f"Synthesizing {len(items)} directed lines (pilot={pilot})...")

    # Bounded concurrency synthesis (6 at a time for fast, reliable generation)
    sem = asyncio.Semaphore(6)

    async def worker(idx, role, text):
        async with sem:
            p = await synth_line(role, text)
            return idx, p

    paths = [None] * len(items)
    results = await asyncio.gather(*(worker(i, r, t) for i, (r, t, _, _) in enumerate(items)))
    for idx, p in results:
        paths[idx] = p
    print("All voice lines synthesized. Decoding, mastering EQ, and mixing timeline...")

    # Decode & EQ each voice segment, compute exact timeline
    lead_in = 1.6  # opening Aegean breeze breath before title
    cursor = int(lead_in * SR)
    voice_events = []
    sfx_events = []

    for i, (role, text, pause_sec, sfx_cue) in enumerate(items):
        cfg = VOICES[role]
        arr = decode_to_stereo_f32(paths[i], af_filter=eq_filter_for(cfg["eq"]))
        arr = trim_silence(arr)
        arr = apply_pan(arr, cfg["pan"])
        start_sample = cursor
        voice_events.append((start_sample, arr))
        if sfx_cue:
            sfx_start = max(0, start_sample + int(sfx_cue.get("offset", 0.0) * SR))
            sfx_events.append((sfx_start, sfx_cue))
        cursor += len(arr) + int(pause_sec * SR)

    total_samples = cursor + int(1.5 * SR)
    for sfx_start, cue in sfx_events:
        total_samples = max(total_samples, sfx_start + int((cue["dur"] + 0.5) * SR))

    master = np.zeros((total_samples, 2), dtype=np.float32)

    # Mix voice tracks
    for start_sample, arr in voice_events:
        end_sample = start_sample + len(arr)
        master[start_sample:end_sample] += arr

    # Mix Foley SFX & sparse swells
    for sfx_start, cue in sfx_events:
        sfx_arr = build_sfx(cue) * float(cue["gain"])
        end_s = min(total_samples, sfx_start + len(sfx_arr))
        master[sfx_start:end_s] += sfx_arr[: end_s - sfx_start]

    # Soft peak safety limiter before ffmpeg loudnorm
    peak = np.max(np.abs(master))
    if peak > 0.92:
        master = np.tanh(master * (0.95 / peak)) * 0.92

    out_path = (
        Path("/Users/doushihao/.gemini/antigravity/brain/443b5347-ba58-4e63-843b-798025e01023/scratch/pilot-prologue-drama.mp3")
        if pilot
        else AUDIO_DIR / "00-prologue.mp3"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)

    # Encode stereo MP3 with broadcast -16 LUFS loudnorm
    cmd = [
        FFMPEG, "-y",
        "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "pipe:0",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-c:a", "libmp3lame", "-b:a", "80k",
        str(out_path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
    proc.communicate(master.astype(np.float32).tobytes())
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed with {proc.returncode}")
    dur_min = total_samples / SR / 60.0
    print(f"DONE -> {out_path} ({out_path.stat().st_size / 1024:.1f} KB, {dur_min:.2f} min)")


if __name__ == "__main__":
    is_pilot = "--pilot" in sys.argv
    asyncio.run(produce(pilot=is_pilot))
