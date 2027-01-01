# ninelives

新版预设写入 `%LOCALAPPDATA%\ninelives\Presets`。未保存过的预设和 Walking 配置会回读旧版数据，旧文件保持不变。

Windows x64 爵士乐生成器 · Demo 0.2.4

完整解压到可写目录，双击 ninelives.exe。需要 Windows 10/11 和 Microsoft Edge WebView2 Runtime。Windows 便携包已包含 Java 运行时。程序使用本机回环连接，无需启动游戏、安装开发工具或登录。保留整个文件夹。

1. 在舞台上方选择风格和预设。左下角选曲，拖动曲名下方的进度条可从指定位置起播。底部中央可重新抽取、播放或停止、切换循环，右下角调节速度。鼠标静止 3.5 秒后菜单和播放区收起，移动即可显示。
2. 点击乐器打开详情。拖动模型改变视角，滚轮缩放。左上角可切换至钢琴的完整 88 键、鼓组俯视或弦乐器琴桥和音孔近景。系统开启减少动态效果时，模型停止自动旋转。右侧「演奏」调整当前风格支持的技法，「混音与 EQ」调整音量、声像、空间混响和均衡。Esc 返回舞台。
3. 「总谱」显示旋律、钢琴伴奏、贝斯、鼓组和启用时的吉他六线谱。点击五线谱音符或拖动进度条起播。「高级」可调整音型权重、和弦排列与独听。导出 MP3 使用当前混音。
4. 每次启动载入 default，Felix 保留 0.2.0 的演奏参数。两套预设分别自动保存到当前 Windows 用户的本地数据目录，不会覆盖内置规则。音型编辑窗口使用自己的保存按钮。独听、播放位置和临时抽取结果不写入预设。

空间混响初始为 0，在原有钢琴、鼓组混响之外额外添加。钢琴和吉他切换伴奏时保留各自的音量与效果。

## 本机鼓组

启动时优先检查程序旁的 HQJazzKit 目录，其次检查 `%LOCALAPPDATA%\ninelives\HQJazzKit`。可放入自己获授权的同名 WAV，名称为 Ride、Crash、HHClosed、HHOpen、HHPedal、Kick1、SnareHit、SnareSide、Tom2、Tom3、Tom4 加 2、5、7 三档力度，例如 Ride7.wav。点鼓组查看发现的采样数量。缺失的鼓件使用合成音，鼓刷采样随包提供。

ninelives 提供 Swing Jazz 和 Bossa Nova 两种风格。五首内置曲目用于选择旋律和和声，变奏根据本地规则生成。第三方模型、乐器采样和依赖见 [CREDITS.md](CREDITS.md)。

## 开发

TODO 商用前替换本机鼓组或核实再分发授权。

在 Windows x64 上安装 JDK 21 或更高版本、Maven 和 Git LFS。运行以下命令构建并启动 Java 生成器。

    git lfs pull
    mvn -f java/pom.xml package
    java --enable-native-access=ALL-UNNAMED -jar java/target/ninelives.jar

运行 java\desktop.cmd 构建含 Java 运行时的便携版，输出目录为 Library\Desktop\ninelives。重新打包前先移走上次的输出目录。

网页资源已随源码提供。修改三维展示代码后运行 npm ci 和 npm run build。测试接口通过 java -jar java/target/ninelives.jar --test 启动，地址写入标准输出。

若修改了 `ui/instruments.mjs`，先运行 `npm run models`，在 Edge 打开 [模型导出页](ui/export.html)，分别下载并替换 `models` 中对应的 GLB 文件，再构建应用。钢琴的附加部件在 `ui/workshop.mjs` 中生成，只需重新运行 `npm run build`。

### 舞台实物比例

在低音提琴或吉他详情中选择「琴头近景」查看弦枕和绕弦。低音提琴四根弦按低到高设定为 2.75、2.12、1.64、1.22 毫米。古典吉他参照 [EJ45 弦径表](https://www.samash.com/dej45)，六弦至一弦约为 1.092、0.889、0.737、1.024、0.818、0.711 毫米。前三根低音弦为缠弦，后三根为尼龙单丝。

重新导出弦乐模型后，在项目根目录运行 `node ui/check-strings.mjs`。该检查将导出的弦路径连同半径与其他部件的三角面逐段比较，允许接触，报告超过 0.002 毫米的穿入。检查范围包括相邻琴弦，不包括同一根弦的自接触。

鼓组采用右手五件套。点击爵士鼓组后选「俯看鼓组」，画面下方是鼓凳，左脚控制踩镲，右脚控制底鼓。鼓棒下方为军鼓，前方从左到右为 10 英寸高音通鼓和 12 英寸中音通鼓，右侧为 14 英寸落地通鼓。三只通鼓分别对应混音面板的 Tom 高、中、低。「查看踏板」会暂时隐藏鼓腔、鼓凳及上部支架，可拖动旋转检查两套机械结构。布局参考 [Drumeo 鼓手设置指南](https://www.drumeo.com/beat/how-to-play-drums/)，驱动结构参考 [Yamaha 底鼓踏板](https://usa.yamaha.com/musical-instruments/drums/products/hardware/bass-drum-pedals/features.html)。模型为静态展示。

鼓手左侧为 14 英寸双片踩镲和 16 英寸吊镲，右前方的独立斜臂架承托 18 英寸吊镲，右侧低位为 20 英寸叮叮镲。五片镲面共用深金色锤纹材质。两片吊镲沿用同一路 Crash 音量控制。

键盘两端采用[汉堡式圆边琴臂](https://empac.rpi.edu/sites/default/files/files-programs/2019-08/0411_Pianoply_program.pdf#page=7)。外宽按 156 cm 设计。每端留约 3 mm 活动间隙，侧木宽 103 mm，接缝宽 2 mm，外侧琴臂宽 59 mm。分件尺寸按模型键宽和实物外观推算。

四个 GLB 均按米建模。主舞台统一用 1.42 个场景单位表示 1 米。独立查看时只调整取景。以下规格用于比例校对，外观并非对应厂牌的复刻。

| 乐器 | 模型实测或设定 | 实物参照 |
| --- | --- | --- |
| 三角钢琴 | 琴身约 281 × 156 cm，不含琴凳。88 键宽约 123 cm，白键顶面高 74 cm，凳面高 49 cm | [Steinway D](https://br.steinway.com/en/pianos/steinway/cauda/model-d) 长 274 cm、宽 156 cm。[Yamaha 白键高度](https://faq.yamaha.com/uk/s/article/000001202) 73–75 cm |
| 爵士鼓 | 鼓腔直径 × 深度分别为底鼓 18 × 15、落地嗵鼓 14 × 13、双架子嗵鼓 10 × 7 和 12 × 8 英寸。另配 14 × 5.5 英寸军鼓。鼓毯 204 × 164 cm，厚 8 mm | [Yamaha Stage Custom Bop](https://usa.yamaha.com/musical-instruments/drums/products/drum-sets/stage-custom-birch-bop-kit/) 三件套加配 10 英寸高音通鼓与军鼓 |
| 低音提琴 | 含尾针高约 210 cm，琴身约 110 cm，有效弦长约 106 cm | [Wiedner 3/4 规格](https://www.master-violin-maker.com/interesting/string-instrument-size-chart/) 琴身 111 cm，弦长 105 cm |
| 尼龙弦吉他 | 全长约 99 cm，有效弦长约 65 cm | [Yamaha 古典吉他](https://faq.yamaha.com/ca/s/article/000001431) 标准弦长 65–66 cm |

