window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3136", {
  opcode: "OP_3136",
  guessedName: "SMSG_VOID_STORAGE_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOID_STORAGE_FAILED [3136 / 0x0C40] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
