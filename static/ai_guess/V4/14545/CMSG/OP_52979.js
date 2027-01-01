window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_52979", {
  opcode: "OP_52979",
  guessedName: "CMSG_PETITION_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Guild/Team GUID", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Petition GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_PETITION_QUERY [52979 / 0xCEF3] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
