window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_3666", {
  opcode: "OP_3666",
  guessedName: "SMSG_LEARNED_DANCE_MOVES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Dance Move Id", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk int", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_LEARNED_DANCE_MOVES [3666 / 0x0E52] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
