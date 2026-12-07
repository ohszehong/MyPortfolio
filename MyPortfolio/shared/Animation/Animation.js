export default class Animation {
  source; //Actor

  prevFrameIndex = null;
  currentFrameIndex = 0;
  totalDeltaTimeBeforeNextAnimationFrame = 0;

  animationSpritesheetName;

  //disregarding direction
  activeFrames = [];

  toJSON() {
    const data = {
      name: this.animationSpritesheetName.split("Sheet.png")[0],
      prevFrameIndex: this.prevFrameIndex,
      currentFrameIndex: this.currentFrameIndex,
      totalDeltaTimeBeforeNextAnimationFrame:
        this.totalDeltaTimeBeforeNextAnimationFrame,
    };

    return data;
  }

  constructor(source, animationSpritesheetName, activeFrames) {
    this.source = source;
    this.animationSpritesheetName = animationSpritesheetName;

    //this.initFrames(activeFrames);
    this.activeFrames = [...activeFrames];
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
    if (this.source?.defaultCollision) {
      this.source.currentCollision.ddx =
        this.source.defaultCollision.ddx -
        this.activeFrames[this.currentFrameIndex]?.spritesheetTrimmedX;
      this.source.currentCollision.ddy =
        this.source.defaultCollision.ddy -
        this.activeFrames[this.currentFrameIndex]?.spritesheetTrimmedY;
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
              currentFrameCollisions[i].ddy - chosenFrame.spritesheetTrimmedY,
            width: currentFrameCollisions[i].width,
            height: currentFrameCollisions[i].height,
          };

          refinedCollisions.push(copy);
        }
      }
    }

    return {
      sourceActorName: this.source.actorName,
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
