# 客户端：dsb 命令行与结构化留档

```sh
dsb --help
dsb help script
dsb -e 'return browserUse.help("getBrowserState")' --raw
```

前两条查本机命令。第三条查当前服务端接受的参数，不依赖客户端内置的方法清单。

**迁移说明：** `dsb run`、`dsb batch`、`dsb js`、`dsb state`、`dsb list_methods` 已移除。浏览器动作写进脚本；旧的 HTTP 方法没有因此改名。

## 从文件或标准输入运行

```js
// inspect.js
const item = page.locator(browserUse.args.selector);
return {title: await page.title(), count: await item.count()};
```

```sh
dsb script inspect.js --arg selector=h1 --out counts.json
dsb script - --arg selector=h1 < inspect.js
```

两条命令执行同一段只读代码。脚本使用 UTF-8；`--arg` 可重复，复杂值可用 `--arg-file key=path` 从客户端文件读取。不要把用户输入拼进源代码。

## 选取结果

```sh
dsb script inspect.js --arg selector=h1 --select count
dsb -e 'return await page.title()' --raw
dsb -e 'return await page.title()' --summary
```

默认输出脚本返回值的 JSON。`--select` 从返回值开始选，`--raw` 适合输出字符串，`--summary` 打印步骤数和简短结果。加 `--state` 后从 `{result,state}` 开始选。`--out` 写 JSON 到客户端文件，不保存 HTTP 信封；即使选取或写文件失败，动作也可能已经完成。

## 退出码和留档

```sh
dsb last
dsb history
dsb report --markdown
```

这三条只读客户端自己的留档，不发浏览器请求。使用原来的记录目录和会话；`DSB_SESSION` 是记录标签，不是 `DSB_TASK_ID`。自动留档不含脚本的任意返回值，需要完整结果时在**第一次执行**就用 `--out`。

退出码 `0` 表示成功，`1` 表示传输或协议失败，`2` 表示服务或脚本报错，`3` 表示本机用法错误。不要为了补留档重放提交。见[脚本错误与现场](./server-script.md)和[留档与上传](./09.md)。
