window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1003", {
  opcode: "OP_1003",
  guessedName: "CMSG_CHAT_REPORT_IGNORED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_CHAT_REPORT_IGNORED [1003 / 0x03EB] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
