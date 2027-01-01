window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_4767", {
  opcode: "OP_4767",
  guessedName: "SMSG_DUEL_COUNTDOWN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Timer", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DUEL_COUNTDOWN [4767 / 0x129F] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
