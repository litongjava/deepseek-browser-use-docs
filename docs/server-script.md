# 脚本：在服务端用代码操作浏览器

```sh
dsb -e 'await page.goto(browserUse.args.url); return await page.title()' --arg url=https://example.org --state
```

在[已绑定的任务](./03.md)里运行。客户端只发一次 `POST /playwright/command`：方法是 `run_script`，参数是 `code`、`args`、`timeoutMs` 和 `state`。判断、等待和后续动作不必来回经过客户端，也不会在失败后改为逐条重放。

## 代码在哪里运行

```js
const heading = page.getByRole('heading', {name: '订单'});
await expect(heading).toBeVisible();
return await page.evaluate(() => document.title);
```

外层代码在服务端 QuickJS 中运行。`page` 指向任务的当前页，定位器、Frame 和网络对象通过桥接调用 Playwright 的公共接口。只有 `evaluate` 里的函数在网页中运行，能访问 `document`。服务会预热一个未使用的 VM；一次调用结束就销毁该 VM，不会把变量、回调或句柄交给下一次脚本。

```sh
dsb -e 'return (await browserUse.getBrowserState({includeElements:true})).data'
dsb -e 'return browserUse.help("playwright")' --raw
```

`browserUse` 提供服务端注册方法。`getBrowserState` 与 `get_browser_state` 是同一个函数；成功结果在 `.data`。第二条列出桥接支持的成员，不代表 Node Playwright 的所有重载都能用。见[脚本 API 清单](./13.md)。

## 登录表单：传参数，不拼脚本

```js
// login.js：用于自己的测试登录页
await page.getByLabel('用户名').fill(browserUse.args.user);
await page.getByLabel('密码').fill(browserUse.args.text);
await page.getByRole('button', {name: '登录'}).click();
await expect(page.getByRole('heading', {name: '我的账户'})).toBeVisible();
return '已进入账户页';
```

```sh
dsb script login.js --arg user=test-user --arg-file text=private/password.txt --sensitive
```

先打开对应的测试页。参数名 `text` 保留原文，即使密码看起来像数字。文件里只放字段值，不加末尾换行；限制读取权限，不要提交到仓库。需要用户亲自登录或验证时，改用[人工协助](./07.md)。

## 读表格

```js
await expect(page.locator('tbody tr').first()).toBeVisible();
return await page.evaluate(() => Array.from(document.querySelectorAll('table tr'),
  row => Array.from(row.cells, cell => cell.innerText)));
```

这里假定页面只有一张目标表；按行返回表头和单元格，不把整页文本拆成猜测的列。

## 先等响应，再触发查询

```js
const pending = page.waitForResponse(r => r.url().endsWith('/api/orders') && r.status() === 200);
await page.getByRole('button', {name: '查询'}).click();
const response = await pending;
return await response.json();
```

先登记等待，避免漏掉很快返回的响应。正文按请求 ID 读取，不会按 URL 猜是哪一次查询。`page.on`、`once`、`off` 也可监听 `console`、`request`、`response`、`dialog` 和 `download`；监听器在脚本退出时移除。

## 读剪贴板

```js
const origin = await page.evaluate(() => location.origin);
await context.grantPermissions(['clipboard-read'], {origin});
return await page.evaluate(() => navigator.clipboard.readText());
```

只在用户授权的安全来源执行。读取的是浏览器所在环境的剪贴板，不是远端客户端的剪贴板。不要记录其中的凭据。

## 在测试页拦截请求

```js
await page.route('**/api/orders', route => route.fulfill({status: 200, json: {rows: []}}));
const pending = page.waitForResponse('**/api/orders');
await page.getByRole('button', {name: '查询'}).click();
return await (await pending).json();
```

回调必须选择 `fulfill`、`abort` 或 `continue`。这里返回测试数据，不会查询真实订单。规则随脚本结束移除；要提前移除用 `page.unroute`。

## 状态、失败与边界

```sh
dsb -e 'return await page.locator("h1").innerText()' --state --failure-screenshot --verbose
```

`--state` 请求在成功时自动附上最终状态。失败时先看 `error CODE at step N METHOD: message`，再看各步耗时、脚本位置和可安全读取的页面状态。`--failure-screenshot` 仅在能唯一定位可见元素等条件下保存任务内截图；敏感脚本跳过。`--verbose` 补充 VM 和执行耗时。断言重查页面，不重复动作；结果不确定时先观察，不要再提交一次。

脚本默认限时 300 秒，最多 200 个派发步骤，VM 的 WASM 线性内存上限为 64 MiB。不能递归执行脚本，不能读取宿主环境变量、任意文件或直接开套接字。但脚本能以任务已有的登录身份操作页面，只应执行可信代码；它不是租户隔离机制。

服务默认监听 `127.0.0.1:10049`。非回环监听必须在服务和客户端配置同一 `DSB_SERVER_TOKEN`，通过可信 TLS 或隧道连接。令牌保护命令入口，不是加密，也不保护所有历史 HTTP 端点。不要公开上传目录、截图和页面留档。
