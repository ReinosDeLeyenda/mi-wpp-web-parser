window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_7315", {
  opcode: "OP_7315",
  guessedName: "CMSG_GROUP_SET_ROLES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Role", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_GROUP_SET_ROLES [7315 / 0x1C93] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
