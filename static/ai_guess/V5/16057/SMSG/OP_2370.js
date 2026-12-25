window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2370", {
  opcode: "OP_2370",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const mover = readPackedGuid(bytes, off); if (!mover) return null; off = mover.offset;
    if (off + 17 > bytes.length) return null;
    const unkByte = bytes[off++];
    const x = readF32(bytes, off).toFixed(3); off += 4;
    const y = readF32(bytes, off).toFixed(3); off += 4;
    const z = readF32(bytes, off).toFixed(3); off += 4;
    const moveTime = readU32(bytes, off); off += 4;
    const splineType = off < bytes.length ? bytes[off++] : 0;
    return {
      title: "SMSG_ON_MONSTER_MOVE [2370 / 0x0942] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID", mover.formatted],
        ["Start Position (X, Y, Z)", `${x}, ${y}, ${z}`],
        ["Move Time / Tick", `${moveTime}`],
        ["Spline Type", `${splineType} (UnkByte: ${unkByte})`]
      ]
    };
  }
});