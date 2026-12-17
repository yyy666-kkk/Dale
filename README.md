<p align="center">
  <img src="app/src/main/assets/summit.jpg" width="96" alt="Dale 雪山图标">
</p>
<h1 align="center">Dale · 誰</h1>
<p align="center"><strong>记住重要的人，珍惜重要的时刻。</strong><br>Remember who matters.</p>
<p align="center">
  <a href="https://github.com/yyy666-kkk/Dale/releases/download/v1.2/Dale-v1.2.apk"><strong>下载 Android 安装包</strong></a>
  · <a href="https://github.com/yyy666-kkk/Dale/releases/tag/v1.2">v1.2 发布说明</a>
  · <a href="docs/guide.md">使用与构建指南</a>
</p>

Dale 是一款面向 Android 的个人日历和备忘录。它把**农历生日、个人喜好、愿望清单和共同回忆**放在同一张人物卡片里。无需注册，日常记录和日期换算均可离线完成。

<p align="center">
  <img src="docs/images/home.png" width="31%" alt="首页，今日任务与重要的人">
  <img src="docs/images/calendar.png" width="31%" alt="公历和农历月历">
  <img src="docs/images/dark.png" width="31%" alt="深色模式">
</p>

## 一次生日，怎么用 Dale 准备

在「首页 → ＋ → 添加人物 → 一句话识别」里输入一句话。

> 小林的生日是农历九月二十，喜欢吃葡萄，讨厌吃榴莲，最想去的地方是山东。

1. **记下喜好。** Dale 用本地规则提取常见中文表达，你可以核对后保存，也可以直接填表。
2. **排好日期。** 农历九月二十对应 [2026 年 10 月 29 日](https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2026e.pdf) 和 [2027 年 10 月 19 日](https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf)。只需填一次农历生日，以后的公历日期会逐年换算。
3. **提前准备。** 选择提前 7、3、1 天通知，或只选其中几天。当天默认 09:00 响铃，可修改时间或关闭铃声。
4. **留下回忆。** 打开小林的卡片就能看到选蛋糕时该注意什么。把「一起去青岛」加入愿望清单，成行后勾选，再记下这次旅行。

<p align="center">
  <img src="docs/images/card-v12.gif" width="315" alt="点开人物卡片，查看偏好、愿望和回忆，再收回原位">
</p>

## 相比其他应用，Dale 适合谁

下面按具体用途比较。其他产品的功能依据所链接的官方说明，各平台版本可能不同。

| 使用场景 | 同类应用提供的功能 | 选择 Dale 的理由 |
| --- | --- | --- |
| 记住亲友生日 | [Google 日历](https://support.google.com/calendar/answer/13748346?co=GENIE.Platform%3DAndroid&hl=zh-Hans) 可同步通讯录生日、建立生日活动和通知 | 直接记录农历月日，无需导入通讯录。日期、礼物线索和饮食偏好在同一张卡片里 |
| 重要日子倒计时 | [倒数日 Days Matter](https://apps.apple.com/cn/app/id406170251) 支持倒计时、农历日期和云同步 | 查看还有几天的同时，可以翻看这个人的愿望和以往一起做过的事，减少为选礼物翻找零散记录的步骤 |
| 做准备清单 | [Google Keep](https://support.google.com/keep/answer/6395451?co=GENIE.Platform%3DAndroid&hl=zh-Hans) 支持清单和逐项勾选 | 个人愿望直接挂在人物名下。临时的订餐、选礼物清单可以单独放在备忘录中 |
| 长期维护亲友资料 | [Monica](https://www.monicahq.com/en/) 提供联系人、礼物想法、互动记录与自托管选项 | 在一台 Android 手机上即可离线使用，不用配置服务器，还可按人设置农历生日与本机闹钟 |

如果你需要多人协作、网页端管理或自动跨设备同步，Dale v1.2 暂时不提供这些功能。换机时可手动导出和恢复备份。

## 功能一览

| 页面 | 可以做什么 |
| --- | --- |
| 首页 | 浏览今日任务和近期安排，搜索人物、偏好、愿望与回忆，自选 Emoji 或按关系自动匹配 |
| 日历 | 查看公历和农历，按生日、纪念日或日程筛选，添加聚餐、会议和其他提醒，逐条选择是否同步到系统日历 |
| 备忘录 | 写笔记、建清单、勾选进度、搜索和置顶 |
| 设置 | 修改用户名与头像，调整主题色，切换柔光、细雾、通透三种材质，选择浅色、深色或跟随系统，管理提醒与备份 |

v1.2 支持从原位置展开和收回人物卡片。底部导航固定，滑块支持点击和拖动，无弹簧回弹。系统开启减少动画时会简化切换。

<p align="center"><img src="docs/images/navigation.gif" width="412" alt="固定底栏和滑块切换效果"></p>

## 安装与数据

- **系统要求**　Android 13 及以上，目标 Android 17（API 37）。[下载 v1.2 APK](https://github.com/yyy666-kkk/Dale/releases/download/v1.2/Dale-v1.2.apk)。已安装同签名旧版时，直接覆盖更新。首次使用可在「设置 → 通知与响铃」进行 10 秒测试。
- **本地存储**　[应用清单](app/src/main/AndroidManifest.xml) 未声明网络权限。无需登录。备份是未加密的 JSON 文件，含头像和个人资料，请妥善保存，不要上传到公开仓库或 Issue。
- **可选日历同步**　只有选中的事件才会写入系统日历，内容为标题和时间。喜好、愿望及备注留在 Dale 中。生日预写最近三次，打开应用后续排。选择云端日历时，系统可能把事件同步至相应账号。
- **提醒边界**　通知和精确闹钟需分别授权。未授予精确闹钟权限时，通知可能延迟，也不会持续响铃。愿望和回忆本身不触发提醒。
- **日期规则**　支持 1901 至 2100 年。闰月生日在没有对应闰月的年份取同名月份，短月取月末。更多细节见[日期规则](docs/guide.md#日期规则)。

## 构建与验证

Android Java 负责本地存储、闹钟、通知与系统日历，离线 WebView 加载随包提供的界面。可在桌面浏览器打开 [index.html](app/src/main/assets/index.html) 预览界面，手机系统服务须在 Android 上使用。

在 Windows 上准备 JDK 17 和 Android SDK 37，按[构建与测试说明](docs/guide.md#源码和构建)运行 `build.ps1`。本地构建会生成独立签名，不能直接覆盖发布版。

测试覆盖农历换算、跨年提醒、备份恢复、人物卡片、导航位置和动效。截图与动图使用模拟数据。尚未在小米 15 Pro / HyperOS 4 真机验证锁屏响铃、重启恢复、日历读写和实际动画帧率。

### 第三方声明

[Lucide 图标许可](app/src/main/assets/LICENSE-Lucide.txt) · [界面基础样式许可](docs/third-party/AppleDesign.txt)。这些许可仅适用于对应的第三方材料。
