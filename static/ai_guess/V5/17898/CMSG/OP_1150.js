window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_1150", {
  opcode: "OP_1150",
  guessedName: "CMSG_QUERY_INSPECT_ACHIEVEMENTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "CMSG_QUERY_INSPECT_ACHIEVEMENTS [1150 / 0x047E] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
