window.WPP_AI_GUESS.register("V5", "17658", "CMSG", "OP_1524", {
  opcode: "OP_1524",
  guessedName: "CMSG_NAME_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_NAME_QUERY [1524 / 0x05F4] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
