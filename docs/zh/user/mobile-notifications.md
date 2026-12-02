# 移动端通知

在 iOS 和 Android 上，当代理完成、失败或需要你的批准或输入时，获取推送提醒、实时活动和主屏幕小组件。

> 本文件为中文翻译，英文原文：[mobile-notifications.md](../../user/mobile-notifications.md)。

## 前置条件

- 在手机和主机上登录 **T3 Connect**（仅使用直连/Tailscale 连接不会投递后台推送通知）。
- 在主机上启用 **Settings → Sharing & access** 中的 **Publish agent activity**。
- 在移动端的 **Settings → Notifications** 中启用 **Device Notifications**（Android 需要 Android 7.0+ 和 Google Play 服务）。

## 实时更新与小组件

- **实时进度**：启用 **Live Activity Updates**（iOS）、**Agent Live Updates**（Android 16+，若未显示请检查 **Live Update Settings**）或 **Ongoing Agent Activity**（较旧的 Android）。已完成的结果会保持可见最多 15 分钟。
- **静默实时更新（Android 8+）**：保持 **Ongoing agent activity** 开启，并在 Android 系统通知设置中关闭 **Agent alerts**。
- **iOS 小组件**：将 **Agent Activity** 小组件添加到主屏幕或锁屏（打开 T3 时刷新；未完成的工作在 10 分钟后标记为已过期）。

## 说明

- 移动应用位于前台时，普通提醒会被静音，但在另一台设备上查看线程不会让你的手机静音。
- 在 Android 系统设置中强制停止 T3 Code 会暂停推送投递，直到你重新打开应用。
