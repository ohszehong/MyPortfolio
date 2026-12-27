import ProjectileActor from "../../../Actors/ProjectileActor.js";
import VFXHitBoxActor from "../../../Actors/VFXHitBoxActor.js";

import SummonActorTypes from "../../../Standards/SummonActorTypes.json" with { type: "json" };
import CollisionTypes from "../../../Standards/CollisionTypes.json" with { type: "json" };
import TargetTypes from "../../../Standards/TargetTypes.json" with { type: "json" };

export default function playAllActorsAnimation(gameStatesManager, deltaTime) {
  if (!gameStatesManager) return;

  const playerActor = gameStatesManager.playerActor;
  const allyPawnActors = gameStatesManager.allyPawnActors;
  const enemyPawnActors = gameStatesManager.enemyPawnActors;
  const summonedActors = gameStatesManager.summonedActors;
  const tileActors = gameStatesManager.tileActors;

  if (playerActor) {
    const currentFrameData = playerActor.playAnimation(deltaTime);
    _handleCurrentFrameData(gameStatesManager, playerActor, currentFrameData);
  }

  allyPawnActors.forEach((actor) => {
    const currentFrameData = actor.playAnimation(deltaTime);
    _handleCurrentFrameData(gameStatesManager, actor, currentFrameData);
  });

  enemyPawnActors.forEach((actor) => {
    const currentFrameData = actor.playAnimation(deltaTime);
    _handleCurrentFrameData(gameStatesManager, actor, currentFrameData);
  });

  //currently tileActors do not have any frame data that needs to be processed
  tileActors.forEach((actor) => {
    actor.playAnimation(deltaTime);
  });

  //do summonedActors last because new summonedActors might be spawned during pawnActor playAnimation...
  summonedActors.forEach((actor) => {
    const currentFrameData = actor.playAnimation(deltaTime);
    _handleCurrentFrameData(gameStatesManager, actor, currentFrameData);
  });
}

function _handleCurrentFrameData(gameStatesManager, actor, currentFrameData) {
  let collisionsData_ORIGINAL = [];
  if (currentFrameData.collisions?.length > 0) {
    currentFrameData.collisions.forEach((collision) => {
      const collisionData = {
        source: actor,
        active: collision.active,
        collisionType: collision.collisionType,
        ddx: collision.ddx,
        ddy: collision.ddy,
        width: collision.width,
        height: collision.height,
        duration: collision.duration,
      };

      if (currentFrameData.ability) {
        collisionData.abilityRef = currentFrameData.ability;
        collisionData.target = currentFrameData.ability.target;
      }
      //for summonedActor on straight line/path
      else {
        collisionData.target = actor.targetActor?.currentCollision?.targetType;
      }

      collisionsData_ORIGINAL.push(collisionData);
    });

    let collisionsData_REVAMP = [];

    //rotate collision boxes based on projectile's currentFacingAngleInRadians
    if (actor.summonActorType === SummonActorTypes.Projectile) {
      if (actor.currentFacingAngleInRadians != undefined) {
        const cos = Math.cos(actor.currentFacingAngleInRadians);
        const sin = Math.sin(actor.currentFacingAngleInRadians);

        currentFrameData.collisions.forEach((collision) => {
          let newCollisionData = {};

          const widthToCollisionCenter = collision.ddx + collision.width / 2;
          const heightToCollisionCenter = collision.ddy - collision.height / 2;

          const ddx2 = collision.ddx + collision.width;
          const ddy2 = collision.ddy - collision.height;

          newCollisionData.source = actor;
          newCollisionData.target =
            actor.targetActor?.currentCollision?.targetType;
          newCollisionData.active = collision.active;
          newCollisionData.collisionType = collision.collisionType;
          newCollisionData.duration = collision.duration;
          newCollisionData.rotated = true;

          //these are just the offset, add origin actor position to the corners later
          newCollisionData.corners = [
            [collision.ddx, collision.ddy],
            [ddx2, collision.ddy],
            [ddx2, ddy2],
            [collision.ddx, ddy2],
          ].map(([ddx, ddy]) => {
            //Translate to collision center
            const translatedDdx = ddx - widthToCollisionCenter;
            const translatedDdy = ddy - heightToCollisionCenter;

            //rotate
            const rotatedDdx = translatedDdx * cos - translatedDdy * sin;
            const rotatedDdy = translatedDdx * sin + translatedDdy * cos;

            return [
              rotatedDdx + widthToCollisionCenter,
              rotatedDdy + heightToCollisionCenter,
            ];
          });

          collisionsData_REVAMP.push(newCollisionData);
        });
      }
    } else if (actor.summonActorType === SummonActorTypes.VFXHitBox) {
      //if VFXHitBoxActor has a position meaning it can be stretched
      if (actor.position) {
        currentFrameData.collisions.forEach((collision) => {
          let newCollisionData = {
            source: actor,
            target: actor.targetActor?.currentCollision?.targetType,
            active: collision.active,
            collisionType: collision.collisionType,
            ddx: collision.ddx,
            ddy: collision.ddy,
            height: collision.height,
            duration: collision.duration,
          };

          const actualWidthToTarget = Math.abs(
            actor.targetedPosition?.dx - actor.position.dx,
          );

          if (!isNaN(actualWidthToTarget)) {
            newCollisionData.width = actualWidthToTarget + newCollisionData.ddx;
          }

          collisionsData_REVAMP.push(newCollisionData);

          //add currentActualWidth to currentRenderData for rendering
          actor.currentRenderData.frameData.spritesheetOffset.currentActualWidth =
            actualWidthToTarget;
        });
      }
    }

    const collisions =
      collisionsData_REVAMP.length > 0
        ? collisionsData_REVAMP
        : collisionsData_ORIGINAL;

    gameStatesManager.spawnCollisions.push(...collisions);
  }

  if (!currentFrameData.summons || currentFrameData.summons.length <= 0) return;

  currentFrameData.summons.forEach((summon) => {
    let newSummonedActor = null;

    let scalingType = "none";
    let scalingValue = 1;
    let singleTarget = true;

    if (currentFrameData.ability) {
      scalingType = currentFrameData.ability.scalingType;
      scalingValue = currentFrameData.ability.scalingValue;
      singleTarget = currentFrameData.ability.singleTarget;
    }

    if (summon.projectile) {
      const projectileName = summon.projectile.projectileName;

      const projectileBlobDictionary =
        gameStatesManager.summonActorsBlobDictionary.projectiles[
          projectileName
        ];
      let hitVFXBlobDictionary = null;

      if (summon.hitVFX) {
        hitVFXBlobDictionary =
          gameStatesManager.summonActorsBlobDictionary.hitVFXs[summon.hitVFX];
      }

      const currentSpritesheetTrimmedX =
        currentFrameData.frameData.spritesheetTrimmedX;
      const currentSpritesheetTrimmedY =
        currentFrameData.frameData.spritesheetTrimmedY;
      let trueDx = actor.position.dx;
      if (actor.defaultCollision?.targetType === TargetTypes.ally) {
        trueDx += summon.projectile.x + currentSpritesheetTrimmedX;
      } else {
        trueDx -= summon.projectile.x + currentSpritesheetTrimmedX;
      }

      const truePosition = {
        dx: trueDx,
        dy:
          actor.position.dy - summon.projectile.y + currentSpritesheetTrimmedY,
      };

      const travellingSpeed = summon.projectile.travellingSpeed;
      const targetActor = actor.targetActor;
      const homing = summon.homing;

      const metaData = ProjectileActor.constructProjectileMetaData(
        projectileName,
        actor,
        actor.facingDirection,
        truePosition,
        null,
        scalingType,
        scalingValue,
        targetActor,
        null,
        homing,
        singleTarget,
        travellingSpeed,
        null,
        projectileBlobDictionary,
        hitVFXBlobDictionary,
        null,
        null,
      );

      newSummonedActor = new ProjectileActor(metaData);
    } else if (summon.vfx) {
      const VFXHitBoxBlobDictionary =
        gameStatesManager.summonActorsBlobDictionary.vfxs[summon.vfx];

      const targetActor = actor.targetActor;
      const homing = summon.homing;

      let position = null;

      if (summon.stretchToTarget) {
        //if position is not null for VFXHitBoxActor, it means the VFX will be stretched from said position to targetPosition
        //VFXHitBoxActor can't be rotated as of now, so it can only be stretched in a straight line
        position = {
          dx: actor.position.dx + summon.ddx,
          dy: actor.position.dy + summon.ddy,
        };
      }

      const metaData = VFXHitBoxActor.constructVFXHitBoxMetaData(
        actor,
        summon.vfx,
        actor.facingDirection,
        position,
        null,
        scalingType,
        scalingValue,
        targetActor,
        null,
        homing,
        singleTarget,
        null,
        VFXHitBoxBlobDictionary,
        null,
      );

      newSummonedActor = new VFXHitBoxActor(metaData);
    }

    gameStatesManager.summonedActors.push(newSummonedActor);
  });
}
