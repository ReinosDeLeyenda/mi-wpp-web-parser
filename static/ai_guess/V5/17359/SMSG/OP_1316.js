window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_1316", {
  opcode: "OP_1316",
  guessedName: "SMSG_FAILED_PLAYER_CONDITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_FAILED_PLAYER_CONDITION [1316 / 0x0524] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
