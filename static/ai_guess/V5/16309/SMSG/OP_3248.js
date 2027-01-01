window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3248", {
  opcode: "OP_3248",
  guessedName: "SMSG_PET_BATTLE_REQUEST_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Reason", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_PET_BATTLE_REQUEST_FAILED [3248 / 0x0CB0] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
