window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17845", {
  opcode: "OP_17845",
  guessedName: "CMSG_PETITION_SHOW_SIGNATURES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_PETITION_SHOW_SIGNATURES [17845 / 0x45B5] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
