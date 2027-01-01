window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_3127", {
  opcode: "OP_3127",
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
      title: "CMSG_GUILD_BANK_BUY_TAB [3127 / 0x0C37] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
