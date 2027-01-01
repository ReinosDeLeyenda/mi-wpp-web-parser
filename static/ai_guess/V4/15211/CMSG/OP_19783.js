window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19783", {
  opcode: "OP_19783",
  guessedName: "CMSG_REQUEST_PARTY_MEMBER_STATS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_REQUEST_PARTY_MEMBER_STATS [19783 / 0x4D47] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
