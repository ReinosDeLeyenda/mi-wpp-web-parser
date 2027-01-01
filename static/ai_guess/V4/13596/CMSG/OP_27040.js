window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_27040", {
  opcode: "OP_27040",
  guessedName: "CMSG_QUERY_INSPECT_ACHIEVEMENTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "CMSG_QUERY_INSPECT_ACHIEVEMENTS [27040 / 0x69A0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
