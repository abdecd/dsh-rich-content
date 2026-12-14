# 0.7.0 · DSH 0.3.0-rc.1 上下文投影

`dsh-agent-loop/src/agent.ts` 在请求构建时调用 `session.deriveMessages()`，而 `dsh-client-ui-chat/src/client/conversation-nodes/assistant.ts` 读取原始 `event.data.message.content`。利用这一差异，宿主通过 `sessions.registerMessageProjection` 在现有 `turn/end` 事件上投影，不添加插件日志事件、不改原文、无模型或文件工具调用。原始源码已在会话日志中，因此不另存工作区文件。不是对存储的删除或脱敏。

正常 completed 回合，最后一条无工具调用、未中断的 assistant/message，独立且闭合的 svg（>800 UTF-16 单元）和 html-preview（>1000）变为包含标题（如有）、事件序号:文本块索引:抽离序号、短指纹的说明。说明不是文件，也不提供自动回读。模型需要精确修改时，从历史原文取回或在 UI 复制源码。保留正文和其他文本块；不裁剪 reasoning、工具、用户、普通 html、未闭合围栏。仅压缩发生变化的消息，派生副本移除不再匹配的 source.replayState；适配器可能以外来历史方式重放，历史前缀缓存可能失效。

这是版本相关扩展：注册 API 存在，但复用 turn/end 而非自有事件依赖当前 surface 实现。每轮都会触发 contentGeneration 更新；启用或移除时必须完整重启宿主，不要对活跃会话热卸载（SurfaceManager 会拒绝丢失投影定义）。其他插件已注册该事件时跳过。旧会话恢复也会按相同规则投影。禁用后完整重启并重开未压缩的原始会话可恢复原文派生；已发生的宿主摘要、历史裁剪、模型响应不会因此回滚。没有修改已发送的请求。

`DSH_STORE=/absolute/path/to/@deepseek-ai/dsh-session-store pnpm test` 使用真实 Cordis、SessionStore、Session.fromData 与内存事件容器验证注册、流结束前后、日志保留、启用/禁用后恢复和 foldSurface。未连接真实提供商；不等价于供应商计费测试。
