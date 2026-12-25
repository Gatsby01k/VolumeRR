import test from "node:test";
import assert from "node:assert/strict";
import {
  createRigGeometry,
  projectRigHand,
  solvePaperGrip,
} from "../lib/manta/renderer";
import { clipDuration, restPose, sampleManta } from "../lib/manta/motion";
import { reactionDuration } from "../lib/domain/companion";
import rig from "../lib/manta/rig.json";

test("Manta has a finite volume below 8k triangles, with real eyelids and a face independent of fin deformation", () => {
  const model = createRigGeometry(),
    count = model.vertices.length / 21;
  assert(model.triangles > 1000 && model.triangles <= 8000);
  assert([...model.indices].every((i) => i < count));
  assert([...model.vertices].every(Number.isFinite));
  let cream = 0,
    lids = 0,
    volume = 0;
  for (let i = 0; i < count; i++) {
    const offset = i * 21,
      kind = model.vertices[offset + 20];
    if (Math.abs(model.vertices[offset + 1]) > 0.2) volume++;
    if (kind === 2) {
      cream++;
      assert(
        model.vertices.slice(offset + 8, offset + 20).every((x) => x === 0),
      );
    }
    if (
      kind >= 5 &&
      kind <= 8 &&
      model.vertices
        .slice(offset + 17, offset + 20)
        .some((x) => Math.abs(x) > 0.01)
    )
      lids++;
  }
  assert(cream > 100 && lids > 100 && volume > 100);
});
test("Every gesture ends at the same rig pose and shares the semantic controller's duration", () => {
  for (const action of [
    "explore",
    "brief_added",
    "attention",
    "enquiry_received",
  ] as const) {
    assert.equal(clipDuration[action], reactionDuration[action]);
    assert.deepEqual(sampleManta(action, clipDuration[action]), restPose);
    assert.deepEqual(
      sampleManta(action, clipDuration[action] + 1000),
      restPose,
    );
  }
  assert.deepEqual(sampleManta("reveal", 800), restPose);
  assert.equal(sampleManta("reveal", 730).blink, 1);
});
test("The fin stays attached to the paper throughout the lift, at desktop and mobile sizes", () => {
  const hand = createRigGeometry().hand;
  for (const width of [88, 220, 280]) {
    const mobile = width === 88,
      bank = mobile ? Math.PI / 4 : 0;
    const base = projectRigHand(hand, restPose, bank);
    for (let ms = 300; ms < 620; ms += 5) {
      const pose = sampleManta("reveal", ms),
        point = projectRigHand(hand, pose, bank);
      const move = solvePaperGrip(hand, pose, width, bank, mobile);
      const x = ((point[0] + move[0] - base[0]) * width) / rig.orthoScale;
      const y = ((point[2] + move[1] - base[2]) * width) / rig.orthoScale;
      const drag = pose.lift * (mobile ? width / 280 : 1);
      assert(Math.abs(x - (mobile ? 0 : -drag)) < 0.00001);
      assert(Math.abs(y - (mobile ? drag : 0)) < 0.00001);
      assert(drag <= 12);
    }
  }
});
