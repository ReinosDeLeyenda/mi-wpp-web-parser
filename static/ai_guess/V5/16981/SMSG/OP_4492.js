window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_4492", {
  opcode: "OP_4492",
  guessedName: "SMSG_PET_BATTLE_REQUEST_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Reason", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_PET_BATTLE_REQUEST_FAILED [4492 / 0x118C] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
