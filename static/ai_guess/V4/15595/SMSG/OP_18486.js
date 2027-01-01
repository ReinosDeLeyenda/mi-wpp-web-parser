window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_18486", {
  opcode: "OP_18486",
  guessedName: "SMSG_DUEL_COUNTDOWN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Timer", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DUEL_COUNTDOWN [18486 / 0x4836] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
