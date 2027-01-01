window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_28198", {
  opcode: "OP_28198",
  guessedName: "CMSG_GUILD_BANK_SET_TAB_TEXT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Tab Id", ${bytes[off]}]); off += 1;
    let sEnd_10 = off; while (sEnd_10 < bytes.length && bytes[sEnd_10] !== 0) sEnd_10++;
    if (sEnd_11 >= bytes.length) return null;
    fields.push(["Tab Text", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_12))]); off = sEnd_12 + 1;
    return {
      title: "CMSG_GUILD_BANK_SET_TAB_TEXT [28198 / 0x6E26] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
