import FacingDirections from "../../../Standards/FacingDirections.json" with { type: "json" };
import SummonActorTypes from "../../../Standards/SummonActorTypes.json" with { type: "json" };
import CharacterStateTypes from "../../../Standards/CharacterStateTypes.json" with { type: "json" };
import TargetTypes from "../../../Standards/TargetTypes.json" with { type: "json" };

export default function applyMovement(
  actor,
  mapMaxWidth,
  mapMaxHeight,
  deltaTime,
  applyMaximumWalkingDistanceOnAllyActors = true,
) {
  const deltaPercent = deltaTime / 1000;
  const actorMovespeed = actor.actorCurrentStats.movespeed;

  //for rewinding
  actor.previousPosition = { ...actor.position };

  if (actor.summonActorType === SummonActorTypes.Projectile) {
    if (actor.hasReachedTarget) return;

    //for projectile, destroy itself if the targetActor is already dying and it is homing + singleTarget
    //only update target position if homing is true, otherwise use the same target position
    if (actor.homing) {
      if (actor.singleTarget) {
        if (
          actor.targetActor?.actorState == null ||
          actor.targetActor?.actorState === CharacterStateTypes.dying
        ) {
          actor.hasReachedTarget = true;
          return;
        }
      }
      actor.updateTargetPositionBasedOnTargetActor();
    }

    //check with summonedActor's targetActor dy instead of its targetPosition that has been centered
    if (actor.targetActor?.position?.dy != actor.from?.position?.dy) {
      //rotate only if the target is not on the same path
      const currentTargetedPosition = actor.targetPosition;

      const vecX = currentTargetedPosition.dx - actor.position.dx;
      const vecY = currentTargetedPosition.dy - actor.position.dy;

      //get angle in radians toward target
      let targetAngle = Math.atan2(vecY, vecX);

      if (actor.facingDirection === FacingDirections.left) {
        targetAngle += Math.PI;
      }

      //snap to the targetAngle instantly in the beginning
      //if (actor.currentFacingAngleInRadians === undefined) {
      actor.currentFacingAngleInRadians = targetAngle;
      //}

      const MINIMUM_ANGLE_DIFF_FOR_CHANGE = 0.05; //in radian
      let diff = targetAngle - actor.currentFacingAngleInRadians;

      if (Math.abs(diff) >= MINIMUM_ANGLE_DIFF_FOR_CHANGE) {
        diff = ((diff + Math.PI) % (2 * Math.PI)) - Math.PI;
        const maxStep = actor.angularSpeed * deltaPercent;
        actor.currentFacingAngleInRadians += Math.max(
          -maxStep,
          Math.min(maxStep, diff),
        );
      }

      const dxStep =
        Math.cos(actor.currentFacingAngleInRadians) *
        actor.actorCurrentStats.movespeed *
        deltaPercent;

      const dyStep =
        Math.sin(actor.currentFacingAngleInRadians) *
        actor.actorCurrentStats.movespeed *
        deltaPercent;

      if (actor.facingDirection === FacingDirections.left) {
        actor.position.dx -= dxStep;
        actor.position.dy -= dyStep;
      } else {
        actor.position.dx += dxStep;
        actor.position.dy += dyStep;
      }
      return;
    }
  } else if (actor.summonActorType === SummonActorTypes.VFXHitBox) {
    if (actor.homing) {
      actor.updateTargetPositionBasedOnTargetActor();
    }
    return;
  }

  if (applyMaximumWalkingDistanceOnAllyActors) {
    if (actor.currentCollision?.targetType === TargetTypes.ally) {
      const MAXIMUM_WALKING_DISTANCE = 410;
      if (actor.position?.dx >= MAXIMUM_WALKING_DISTANCE) {
        return;
      }
    }
  }

  let mapMaxWidthAfterOffset = mapMaxWidth;
  let mapMaxHeightAfterOffset = mapMaxHeight;
  if (actor.currentCollision) {
    mapMaxWidthAfterOffset -=
      actor.currentCollision.width + actor.currentCollision.ddx;
    mapMaxHeightAfterOffset -=
      actor.currentCollision.height + actor.currentCollision.ddy;
  }

  switch (actor.facingDirection) {
    case FacingDirections.up:
      actor.position.dy = Math.max(
        0,
        actor.position.dy - actorMovespeed * deltaPercent,
      );
      break;

    case FacingDirections.down:
      actor.position.dy = Math.min(
        mapMaxHeightAfterOffset,
        actor.position.dy + actorMovespeed * deltaPercent,
      );
      break;

    case FacingDirections.left:
      actor.position.dx = Math.max(
        0,
        actor.position.dx - actorMovespeed * deltaPercent,
      );
      break;

    case FacingDirections.right:
      actor.position.dx = Math.min(
        mapMaxWidthAfterOffset,
        actor.position.dx + actorMovespeed * deltaPercent,
      );
      break;
  }
}
