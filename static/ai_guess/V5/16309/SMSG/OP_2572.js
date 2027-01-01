window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_2572", {
  opcode: "OP_2572",
  guessedName: "SMSG_DUEL_COUNTDOWN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Timer", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DUEL_COUNTDOWN [2572 / 0x0A0C] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
