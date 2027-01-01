window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_14003", {
  opcode: "OP_14003",
  guessedName: "CMSG_GUILD_BANK_BUY_TAB",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Tab Id", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_GUILD_BANK_BUY_TAB [14003 / 0x36B3] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
