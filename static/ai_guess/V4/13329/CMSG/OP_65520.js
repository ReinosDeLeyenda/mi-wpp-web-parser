window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_65520", {
  opcode: "OP_65520",
  guessedName: "CMSG_QUERY_PET_NAME",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pet number", ${readI32(bytes, off)}]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Guid", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_QUERY_PET_NAME [65520 / 0xFFF0] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
