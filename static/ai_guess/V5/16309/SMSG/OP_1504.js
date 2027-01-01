window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1504", {
  opcode: "OP_1504",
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
      title: "SMSG_LEARNED_DANCE_MOVES [1504 / 0x05E0] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
