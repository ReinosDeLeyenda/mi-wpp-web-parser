window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11647", {
  opcode: "OP_11647",
  guessedName: "CMSG_GUILD_BANK_UPDATE_TAB",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Banker", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["BankTab", ${bytes[off]}]); off += 1;
    let sEnd_12 = off; while (sEnd_12 < bytes.length && bytes[sEnd_12] !== 0) sEnd_12++;
    if (sEnd_13 >= bytes.length) return null;
    fields.push(["Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_14))]); off = sEnd_14 + 1;
    let sEnd_15 = off; while (sEnd_15 < bytes.length && bytes[sEnd_15] !== 0) sEnd_15++;
    if (sEnd_16 >= bytes.length) return null;
    fields.push(["Icon", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_17))]); off = sEnd_17 + 1;
    return {
      title: "CMSG_GUILD_BANK_UPDATE_TAB [11647 / 0x2D7F] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
