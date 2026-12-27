export default class Actor {
  staticId;
  tempId;

  actorName;

  position;
  previousPosition; //for rewinding if blocked by something
  frameBasedPosition; //position based on current frame

  /**
   * @typedef {Object} Collision
   * @property {number} collisionType
   * @property {number} ddx
   * @property {number} ddy
   * @property {boolean} active
   * @property {number} target
   * @property {number} width
   * @property {number} height
   */

  /** @type {Collision} */
  defaultCollision = null;

  /** @type {Collision} */
  currentCollision = null;

  selectable;

  //used for picking the correct spritesheet on the blob dictionary for rendering, playAnimation will issue latest render data
  currentRenderData = {};

  facingDirection;

  shouldBeDestroyed = false;

  constructor(
    staticId,
    tempId,
    actorName,
    facingDirection,
    position = { dx: 0, dy: 0 },
    defaultCollision = null,
    selectable = false,
  ) {
    if (tempId) {
      this.tempId = tempId;
    } else {
      this.tempId = crypto.randomUUID();
    }

    this.actorName = actorName;
    this.facingDirection = facingDirection;

    if (position) {
      this.position = { ...position };
    }

    if (defaultCollision && Object.keys(defaultCollision).length > 0) {
      this.defaultCollision = { source: this, ...defaultCollision };
      this.currentCollision = {
        source: this,
        active: defaultCollision.active,
        collisionType: defaultCollision.collisionType,
        ddx: defaultCollision.ddx,
        ddy: defaultCollision.ddy,
        width: defaultCollision.width,
        height: defaultCollision.height,
        target: defaultCollision.target,
        targetType: defaultCollision.targetType,
      };
    }

    this.selectable = selectable;
    this.frameBasedPosition = {
      dx: 0,
      dy: 0,
    };
  }

  applyMovement(mapMaxWidth, mapMaxHeight, deltaTime) {}

  playAnimation(deltaTime) {}

  updateCurrentRenderData(currentActiveFrameData) {
    this.currentRenderData.animationSpritesheetDirection =
      currentActiveFrameData.animationSpritesheetDirection;
    this.currentRenderData.animationSpritesheetName =
      currentActiveFrameData.animationSpritesheetName;
    this.currentRenderData.frameData = currentActiveFrameData.frameData;
    this.currentRenderData.collisions = currentActiveFrameData.collisions;
    this.currentRenderData.summons = currentActiveFrameData.summons;
  }

  recoverLatestAnimationsData(Animation, latestAnimationData) {
    Animation.prevFrameIndex = latestAnimationData.prevFrameIndex;
    Animation.currentFrameIndex = latestAnimationData.currentFrameIndex;
    Animation.totalDeltaTimeBeforeNextAnimationFrame =
      latestAnimationData.totalDeltaTimeBeforeNextAnimationFrame;
  }

  toJSON() {
    let copy = { ...this.defaultCollision };
    delete copy.source;

    const data = {
      staticId: this.staticId,
      tempId: this.tempId,
      actorName: this.actorName,
      facingDirection: this.facingDirection,
      position: this.position,
      defaultCollision: copy,
      selectable: this.selectable,
    };

    return data;
  }

  clearProperties() {
    this.staticId = null;
    this.tempId = null;
    this.actorName = null;
    this.position = null;
    this.previousPosition = null;
    this.defaultCollision = null;
    this.selectable = null;
    this.currentRenderData = null;
    this.facingDirection = null;
  }

  destroy() {
    this.clearProperties();
  }
}
