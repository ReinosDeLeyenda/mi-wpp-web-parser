window.WPP_AI_GUESS.register("V5", "17658", "SMSG", "OP_158", {
  opcode: "OP_158",
  guessedName: "SMSG_FLIGHT_SPLINE_SYNC",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Duration modifier", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    const pg_10 = readPackedGuid(bytes, off); if (!pg_10) return null;
    fields.push(["GUID", pg_11.formatted]); off = pg_11.offset;
    return {
      title: "SMSG_FLIGHT_SPLINE_SYNC [158 / 0x009E] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
