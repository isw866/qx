
(function () {
    var req = (typeof $request !== "undefined" && $request) ? $request : {};
    var res = (typeof $response !== "undefined" && $response) ? $response : {};
    var url = req.url || "";
    var host = "";
    var path = "";

    var m = /^https?:\/\/([^\/?#]+)([^?#]*)/i.exec(url);
    if (m) {
        host = m[1].toLowerCase();
        path = (m[2] || "").toLowerCase();
    }

    function reply(obj) {
        $done({ body: JSON.stringify(obj) });
    }

    /* 1) 扫码取件中间页广告（取件前整页广告 / 跳转广告）——最核心
     *    POST rtm.fcbox.com/rtsWeb/api/resource/ad/queryAd
     *    代码里 0 == data.code 才用 data；data 为 {} 时 sdkAdInfo / contractAdInfo 都不存在，
     *    小程序自动 redirectNoAdFallback() 直接进正常取件页。 */
    if (/^rtm(?:-sit\d*)?\.fcbox\.com$/.test(host) &&
        /\/rtsweb\/api\/resource\/ad\/queryad$/.test(path)) {
        return reply({ code: 0, data: {}, msg: "success" });
    }

    /* 2) dsp.fcbox.com —— 丰巢 DSP 广告投放专用域名，整域都是广告接口：
     *    /adSearch/get（浮窗/弹窗，adSlotCode 124957703834、674493487424…）
     *    /adSearch/getMulti（首页 banner / 首页弹窗轮播，663055367655、509175358918…）
     *    /adSearch/getExtendInfo、/adSearch/adPreview、/adTracker/stat 等
     *    以上统一回成功外壳 + data:null（代码要求 code=370100000 且 data 有效才展示）。 */
    if (/^dsp(?:-sit\d*)?\.fcbox\.com$/.test(host)) {
        if (/\/adsearch\/getwechatinterstitialadconfig$/.test(path)) {
            /* 3) 微信插屏广告配置（首页/订单列表/扫码取件完成页）
             *    代码要求 code==="370100000" 且 data 是非空数组才建插屏广告；
             *    返回 code:"0", data:[] → 判定为无配置、直接 return，不创建插屏。 */
            return reply({ code: "0", data: [] });
        }
        return reply({
            code: "370100000",
            data: null,
            extendsMap: { adYlhFlag: "false" }
        });
    }

    /* 4) webchatapp.fcbox.com —— 业务主域，只做两件精确的事： */
    if (/^webchatapp(?:-sit\d*)?\.fcbox\.com$/.test(host)) {
        /* 4a) 首页商业化业务位（微信流量主 banner）：清空后不往首页轮播插广告位 */
        if (/\/commerce\/mobile\/appconfig\/getpositions$/.test(path)) {
            return reply({ code: 0, data: [] });
        }
        /* 4b) 新版（2026-10 之后）响应里可能出现的微信/丰巢广告开关：
         *     只在原响应里已经存在且值为 true/"true" 时改成 false/"false"，
         *     不补字段、不动其它任何字节；兼容字段藏在 JSON 字符串转义里（\"wxAdsFlag\":\"true\"）。
         *     没有命中就原样放行。 */
        var body = res.body;
        if (typeof body === "string" && /wxAdsFlag|fcDspFlag|interstitialErrSwitch/.test(body)) {
            var nb = body
                .replace(/(\\{0,2}"(?:wxAdsFlag|fcDspFlag|interstitialErrSwitch)\\{0,2}"\s*:\s*\\{0,2}")true(\\{0,2}")/g, "$1false$2")
                .replace(/(\\{0,2}"(?:wxAdsFlag|fcDspFlag|interstitialErrSwitch)\\{0,2}"\s*:\s*)true\b/g, "$1false");
            if (nb !== body) {
                return $done({ body: nb });
            }
        }
    }

    /* 其它接口原样放行 */
    $done({});
})();
