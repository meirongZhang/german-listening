# german-listening
Hörbar 是面向 iPhone 和桌面浏览器的德语学习站。每日作业是默认首页，单词本、语法速查、连读弱读、数字听力、生活口语、洗脑循环和错题本可从主导航打开。

[打开 GitHub Pages](https://meirongzhang.github.io/german-listening/)

## 本地预览

使用任意静态 HTTP 服务器提供仓库根目录，打开首页即可。无需构建或安装运行时依赖。GitHub Pages 从 `main` 分支的根目录发布。

## 每日作业和个人数据

浏览器打开网站时按 Europe/Berlin 当地日期生成任务。默认先复习到期内容，单词与综合验收要求 90%，真人听力要求 80%。复习以第 1、2、4、7、15、30 天为基准，答错安排次日重测。听写、中译德、填空与限定句式题按参考答案判定。公开题库用尽时，单词本可添加或批量导入词条。

时长估算以题量为基础；忙碌日单独标记减量结果。结转限量复用未完成的练习题，口语分钟和综合验收每个学习日重新计算。录音需要麦克风和安全来源（GitHub Pages 或 localhost）。有效口语时长用录音期间的语音频段活动估算，无法识别是否说了德语或评价发音。手动补录单独保留，默认不计入达标。

词库、错题、学习日历、计划、设置和录音存入当前浏览器的 IndexedDB。每日作业的「备份与恢复」可以导出完整 JSON，包括本机录音；恢复会替换当前设备的学习数据。GitHub 仓库只存放程序与公开题库。

## 录音授权

11 段真人录音由德国柏林母语者 [Jeuwre](https://commons.wikimedia.org/wiki/User:Jeuwre) 录制，依 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 使用。本站使用 Wikimedia Commons 生成的 MP3 转码，未编辑录音内容。每段原始文件的链接见站内「录音来源与授权」及 `lessons.js`。

A1 数字听写的 270 道题目和 MP3 来自 [A1 德语听力原站](https://a1-zahlen-hoeren.sugaryhill512.chatgpt.site/)，涵盖数字、欧元金额、号码、日期和时间。其音频为 ElevenLabs Marcus 合成语音，站内已标注来源。

连读弱读的两组练习及五段合成音频来自 [Deutsch Hörlabor 的连读练习页](https://deutsch-hoerlabor-mia.sugaryhill512.chatgpt.site/hoeren/)。

单词本、语法资料和本地词典迁自 [Deutsch Pocket A1](https://deutsch-pocket-a1.sugaryhill512.chatgpt.site/)。词典数据发布于 CC BY-SA 4.0，详见 [词典来源与授权](./pocket/dictionary/NOTICE.md)。例句和词条朗读使用浏览器的德语合成语音。原站已有的词卡和复习记录可通过导出、导入 JSON 迁移。

完整句子统一显示在「生活口语 → 句子本」。单词条目的附带例句留在原词卡上。两处共用本地词库，完整备份同时保留词卡和句子卡。
