window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_62207", {
  opcode: "OP_62207",
  guessedName: "CMSG_QUERY_PAGE_TEXT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_QUERY_PAGE_TEXT [62207 / 0xF2FF] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
