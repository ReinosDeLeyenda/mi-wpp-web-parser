window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_5481", {
  opcode: "OP_5481",
  guessedName: "SMSG_VOID_STORAGE_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOID_STORAGE_FAILED [5481 / 0x1569] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
