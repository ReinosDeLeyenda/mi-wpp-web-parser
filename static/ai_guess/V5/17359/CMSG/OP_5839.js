window.WPP_AI_GUESS.register("V5", "17359", "CMSG", "OP_5839", {
  opcode: "OP_5839",
  guessedName: "CMSG_REQUEST_PARTY_MEMBER_STATS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_REQUEST_PARTY_MEMBER_STATS [5839 / 0x16CF] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
