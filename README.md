# FitForge Pro v3.0 — 高透液态玻璃离线 Android APK 工程

基于 **React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS 4 + Capacitor 9.2.1** 构建的离线优先健身与体成分重塑应用，专为练四休一（4-on-1-off）30 天重塑周期与冬日高校宿舍小功率电煮锅热食场景打造。

## 核心特性

- **高透悬浮液态玻璃 UI（5 屏完整实现）**：
  - `训练`：今日训练主界面（主项挂片速算、热身阶梯、今日蛋白质环、卧推 e1RM 趋势、实时组记录与自调节、后台安全时间戳倒计时、崩溃恢复弹窗）
  - `动作`：22 个练四休一动作库 + 动作详情页（前后双视图 34 个精确 Path ID 离线解剖 SVG、3 步离线 SVG 关键帧图解、代偿纠错、防幻觉视频核验直达与个人链接置顶、关节友好平替）
  - `数据`：进度数据页（核心动作 e1RM 多曲线、空腹腰围趋势、30 天训练完成率圆环、练四休一周期热力图、周容量 MEV/MAV/MRV、谭成义式 10 日复盘、6 周周期与 3 大减载触发器、SHA-256 JSON/CSV 备份导出与 v2→v3 无损迁移）
  - `暖食`：今日暖食页（蛋白/热量双色环、宿舍固定四餐打卡、D3/B族/维C随牛/钙片避开牛肉≥2h 补剂铁律、7 日小象超市低功率温食采买清单，绝对禁金枪鱼）
  - `搜索与诊断`（右侧独立圆形按钮）：全库即时搜索、练前 10 秒状态速诊滑块、关节不适一键避让矩阵与 25 分钟精简模式
- **安全与离线基线**：
  - 锁定 `@capacitor/core` & `@capacitor/android >= 9.2.0`（修复 GHSA-7h4g-wwcm-g79w）
  - 零 CDN 依赖，飞行模式全功能可用；`AndroidManifest.xml` 仅声明 `VIBRATE` 与 `WAKE_LOCK`，`allowBackup="false"`，强制竖屏 `portrait`
  - 18 条 Vitest 纯函数算法与防幻觉单测全绿通过

## 本地校验与打包

```bash
npm ci
npm run verify:capacitor
npm run typecheck && npm run test && npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

## GitHub Actions 自动打包签名

推送至 `main` / `master` 分支或手动触发 `.github/workflows/build-apk.yml`：
- 配置 Secrets（`ANDROID_KEYSTORE_BASE64`、`KEYSTORE_PASSWORD`、`KEY_ALIAS`、`KEY_PASSWORD`）时自动输出签名 Release APK；
- 缺失 Secrets 时自动回退 Debug APK 并在 Job Summary 输出 `FitForge-Pro-v3.0.apk` 的 SHA-256 校验值。
