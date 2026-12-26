// 圣诞贺卡静态版配置
// 这个文件存放信件、照片、音乐、外观主题，脱离 Python 后端也能运行。
window.CARD_CONFIG = {
  // 是否禁用手势控制（静态版无后端，手势识别不可用，改为提示使用自动演示）
  handDisabled: true,

  // 信件（称呼 / 正文 / 落款）
  letter: {
    title: "亲爱的小宁宝宝：",
    body: "今晚想把一句没来得及说的话，交给这些星星。\n\n和你在一起，有时候什么特别的事都没发生。但只要和你呆在一起，我就很开心\n\n今年圣诞节，我想和你拍一张照片。等到明年再翻出来，看看那天的我们笑成了什么样。\n\n圣诞快乐。我喜欢你。",
    signature: "想陪你过很多个圣诞节的人"
  },

  // 照片顺序（支持内置冬景与真实照片混排）
  photoOrder: [
    { type: "builtin", index: 5 },
    { type: "builtin", index: 6 },
    { type: "file", url: "./photos/photo1.jpg", name: "微信图片_20261226003003.jpg" },
    { type: "file", url: "./photos/photo2.jpg", name: "微信图片_20261226003014.jpg" },
    { type: "file", url: "./photos/photo3.jpg", name: "微信图片_20261226003009.jpg" },
    { type: "file", url: "./photos/photo4.jpg", name: "微信图片_20261226003018.jpg" },
    { type: "file", url: "./photos/photo5.jpg", name: "微信图片_20261226003022.jpg" },
    { type: "file", url: "./photos/photo6.jpg", name: "微信图片_20261226003316.jpg" },
    { type: "file", url: "./photos/photo7.jpg", name: "拍立得合照" },
    { type: "file", url: "./photos/photo8.jpg", name: "抱着小狮子的睡颜" },
    { type: "file", url: "./photos/photo9.jpg", name: "晚餐合照" }
  ],

  // 照片（保留空数组，实际按上面的 photoOrder 加载）
  photos: [],

  // 音乐（name 显示名，url 相对路径）
  music: [
    { name: "赵海洋 - 瞬间的永恒 (钢琴曲)", url: "./music/music1.mp3" },
    { name: "周杰伦 - 圣诞星 (feat. 杨瑞代)", url: "./music/music2.mp3" }
  ],

  // 外观主题（圣诞树样式：树叶紫色、灯带绿色，其余默认）
  theme: {
    sky: "#0d1730",
    intro: "#b6cdff",
    letter: "#fff2df",
    leaves: "#da78ed",
    lights: "#2ec282",
    star: "#ffe4ad",
    ornaments: "#e6b57f",
    trail: "#69b7ff",
    fireworks: "#c8b5ff",
    photoSpeed: 100,
    brightness: 130,
    backgroundEffect: "snow-meteors"
  }
};
