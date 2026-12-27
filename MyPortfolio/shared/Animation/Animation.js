export default class Animation {
  source; //Actor

  prevFrameIndex = null;
  currentFrameIndex = 0;
  totalDeltaTimeBeforeNextAnimationFrame = 0;

  animationSpritesheetFile;
  animationSpritesheetName;

  //disregarding direction
  activeFrames = [];

  //collision attached to this animation
  collision = null;

  toJSON() {
    const data = {
      name: this.animationSpritesheetName,
      prevFrameIndex: this.prevFrameIndex,
      currentFrameIndex: this.currentFrameIndex,
      totalDeltaTimeBeforeNextAnimationFrame:
        this.totalDeltaTimeBeforeNextAnimationFrame,
    };

    return data;
  }

  constructor(
    source,
    animationSpritesheetFile,
    activeFrames,
    animationCollision,
  ) {
    this.source = source;
    this.animationSpritesheetFile = animationSpritesheetFile;
    this.animationSpritesheetName =
      animationSpritesheetFile.split("Sheet.png")[0];

    //this.initFrames(activeFrames);
    this.activeFrames = [...activeFrames];
    this.collision = animationCollision;
  }

  getCurrentActiveFrameData(deltaTime) {
    let chosenFrame = this.activeFrames[this.currentFrameIndex];

    if (!chosenFrame) {
      console.log("Invalid frame, something went wrong.");
      return;
    }

    //only return true when the last frame is COMPLETED
    let lastFrameIsCompleted = false;

    let currentFrameCollisions = [];
    let summons = [];

    currentFrameCollisions = chosenFrame.collisions;

    //right now the default animation data don't have default summon data [] (no empty array)
    if (chosenFrame.summons) {
      summons = chosenFrame.summons;
    }

    if (this.totalDeltaTimeBeforeNextAnimationFrame >= chosenFrame.duration) {
      this.totalDeltaTimeBeforeNextAnimationFrame = 0;
      this.currentFrameIndex++;

      if (this.currentFrameIndex >= this.activeFrames.length) {
        this.resetAnim();
        lastFrameIsCompleted = true;
      }

      //play next frame
      chosenFrame = this.activeFrames[this.currentFrameIndex];
      currentFrameCollisions = chosenFrame.collisions;

      summons = [];
      if (chosenFrame.summons) {
        summons = chosenFrame.summons;
      }
    } else if (this.currentFrameIndex === this.prevFrameIndex) {
      //ensure that it only spawns collisions/summons only once in that frame
      currentFrameCollisions = [];
      summons = [];
    }

    this.totalDeltaTimeBeforeNextAnimationFrame += deltaTime;
    this.prevFrameIndex = this.currentFrameIndex;

    //offset the trimmed parts to the source currentCollision if they have defaultCollision
    const selectedCollision = this.collision
      ? this.collision
      : this.source?.defaultCollision;

    const spritesheetTrimmedX =
      this.activeFrames[this.currentFrameIndex]?.spritesheetTrimmedX ?? 0;
    const spritesheetTrimmedY =
      this.activeFrames[this.currentFrameIndex]?.spritesheetTrimmedY ?? 0;

    const currentFrameHeight = chosenFrame?.spritesheetOffset?.height ?? 0;

    if (selectedCollision && this.currentFrameIndex === 0) {
      this.source.currentCollision.ddx =
        selectedCollision.ddx - spritesheetTrimmedX;

      //the positional values from the spritesheet data starts from top-left, convert the offset based on bottom-left instead
      this.source.currentCollision.ddy =
        selectedCollision.ddy -
        spritesheetTrimmedY +
        selectedCollision.height -
        currentFrameHeight;

      this.source.currentCollision.width = selectedCollision.width;
      this.source.currentCollision.height = selectedCollision.height;
    }

    //do the same for attack/heal collisions
    let refinedCollisions = [];
    if (currentFrameCollisions?.length > 0) {
      for (let i = 0; i < currentFrameCollisions.length; i++) {
        if (currentFrameCollisions[i]) {
          let copy = {
            source: this.source,
            active: currentFrameCollisions[i].active,
            collisionType: currentFrameCollisions[i].collisionType,
            duration: chosenFrame.duration,
            ddx:
              currentFrameCollisions[i].ddx - chosenFrame.spritesheetTrimmedX,
            ddy:
              currentFrameCollisions[i].ddy -
              chosenFrame.spritesheetTrimmedY +
              currentFrameCollisions[i].height -
              currentFrameHeight,
            width: currentFrameCollisions[i].width,
            height: currentFrameCollisions[i].height,
          };

          refinedCollisions.push(copy);
        }
      }
    }

    return {
      sourceActorName: this.source.actorName,
      animationSpritesheetFile: this.animationSpritesheetFile,
      animationSpritesheetName: this.animationSpritesheetName,
      frameData: this.activeFrames[this.currentFrameIndex],
      collisions: refinedCollisions,
      summons: summons,
      lastFrameIsCompleted: lastFrameIsCompleted,
    };
  }

  //add extra info to the raw frames data so that it can be used in the game
  initFrames(frames) {
    if (frames) {
      if (this.source?.actorName === "p3") {
        console.log("frames: ", frames);
      }
      for (let i = 0; i < frames.length; i++) {
        if (frames[i] && frames[i].collisions) {
          for (let j = 0; j < frames[i].collisions.length; j++) {
            frames[i].collisions[j].source = this.source;

            //so that the engine know when to remove it from the spawnCollisions array
            //frames[i].collisions[j].duration = frames[i].duration;

            // if (this.source?.actorName === "p3") {
            //   console.log(
            //     "duration: ",
            //     frames[i].collisions[j],
            //     frames[i].duration,
            //   );
            // }

            //frames[i].collisions[j].ddx -= frames[i].spritesheetTrimmedX;
            //frames[i].collisions[j].ddy -= frames[i].spritesheetTrimmedY;
          }
        }
      }
    }
  }

  resetAnim() {
    this.prevFrameIndex = null;
    this.currentFrameIndex = 0;
    this.totalDeltaTimeBeforeNextAnimationFrame = 0;
  }
}
