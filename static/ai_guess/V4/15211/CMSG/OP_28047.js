window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_28047", {
  opcode: "OP_28047",
  guessedName: "CMSG_SIGN_PETITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Choice", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SIGN_PETITION [28047 / 0x6D8F] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
