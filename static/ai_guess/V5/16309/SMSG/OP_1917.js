window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1917", {
  opcode: "OP_1917",
  guessedName: "SMSG_FAILED_PLAYER_CONDITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_FAILED_PLAYER_CONDITION [1917 / 0x077D] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
