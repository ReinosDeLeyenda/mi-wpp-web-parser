window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_59616", {
  opcode: "OP_59616",
  guessedName: "SMSG_DUEL_COUNTDOWN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Timer", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DUEL_COUNTDOWN [59616 / 0xE8E0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
