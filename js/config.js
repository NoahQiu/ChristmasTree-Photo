/** 没有照片时展示的卡片；本地服务会自动读取 photos/ 中的图片。 */
export const PHOTO_LIST = Array.from({ length: 20 }, (_, i) => ({
  src: '',
  caption: '2026 Moment'
}));

export const SCENE_CONFIG = {
  treeHeight: 15.5,
  treeBaseRadius: 6.2,
  treeBottomY: -6.8,
  defaultRotSpeed: 0.28,
  counts: {
    goldBalls: 700,
    redBalls: 175,
    greenBalls: 110,
    cubes: 460,
    ledSparkles: 700,
    snow: 950,
    bgStars: 500
  },
  bloom: {
    strength: 0.62,
    radius: 0.52,
    threshold: 0.74
  }
};

export const GESTURE_CONFIG = {
  inferIntervalMs: 120,    // 双手推理约 8 FPS，兼顾响应与 3D 渲染流畅度
  noHandGraceMs: 1200,     // 丢帧缓冲期，防止快速晃动时闪烁提示
  fastMoveThreshold: 0.045 // 高速晃动阈值，超过时冻结手势状态切换
};
