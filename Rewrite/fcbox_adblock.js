
(function () {
    var url = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";
    var path = url.split("?")[0].toLowerCase();
    var out = null;

    function reply(obj) {
        return { body: JSON.stringify(obj) };
    }

    /* 1) 扫码取件中间页广告（取件前弹的广告页 / 跳转第三方广告）——最核心
     *    页面：pages/PickMiddlePage，请求 adSlotCode=4
     *    返回空对象后，t.sdkAdInfo 与 t.contractAdInfo 都不存在，
     *    小程序调用 redirectNoAdFallback()，直接进入正常取件页。 */
    if (/\/rtsweb\/api\/resource\/ad\/queryad$/.test(path)) {
        out = reply({ code: 0, data: {}, msg: "success" });
    }

    /* 2) DSP 单广告位：首页浮窗 / 弹窗广告（adSlotCode 124957703834、674493487424 等）
     *    原逻辑要求 code=370100000 且 data 有效才展示，这里 data 给 null。 */
    else if (/\/adsearch\/get$/.test(path)) {
        out = reply({
            code: "370100000",
            data: null,
            extendsMap: { adYlhFlag: "false" }
        });
    }

    /* 3) DSP 多广告位：首页 banner 广告 / 首页弹窗轮播（adSlotCode 663055367655、509175358918 等）
     *    data 为 null 时：banner 走默认图；首页弹窗轮播不再展示，
     *    插屏广告分支会被第 4 条一起掐掉。 */
    else if (/\/adsearch\/getmulti$/.test(path)) {
        out = reply({ code: "370100000", data: null });
    }

    /* 4) 微信插屏广告配置（首页 / 订单列表 / 扫码取件完成页）
     *    代码里要求 code === "370100000" 且 data 为有效数组，否则视为无配置、不展示广告。 */
    else if (/\/adsearch\/getwechatinterstitialadconfig$/.test(path)) {
        out = reply({ code: "0", data: [] });
    }

    /* 5) 首页「商业化业务位」（微信流量主 banner）：清空后首页只保留默认 banner */
    else if (/\/commerce\/mobile\/appconfig\/getpositions$/.test(path)) {
        out = reply({ code: 0, data: [] });
    }

    if (out) {
        $done(out);
    } else {
        $done({});
    }
})();
