/* 画面の設定(木箱の画像と、3本の水引のタップ範囲)
   座標は「木箱画像(assets/hero/box.jpg)」を 674×958 としたときの位置です。
   画像を差し替えたときは、width/height と各水引の位置を合わせて直してください。
     x,y,w,h … タップできる範囲(左上の位置と、幅・高さ)
     knot    … 水引の結び目の中心(光と結び目のアニメが出る場所) */
window.GOEN_CONFIG = {
  hero: {
    image: "assets/hero/box.jpg",
    width: 674,
    height: 958,
    slots: [
      { key: "shu", label: "朱の糸", x: 76,  y: 505, w: 178, h: 342, knot: { x: 168, y: 572 } },
      { key: "ai",  label: "藍の糸", x: 258, y: 505, w: 164, h: 342, knot: { x: 345, y: 568 } },
      { key: "kin", label: "金の糸", x: 428, y: 505, w: 212, h: 342, knot: { x: 535, y: 572 } }
    ]
  }
};
