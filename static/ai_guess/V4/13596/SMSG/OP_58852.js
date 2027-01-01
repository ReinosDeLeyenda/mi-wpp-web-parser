window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_58852", {
  opcode: "OP_58852",
  guessedName: "SMSG_NEW_TAXI_PATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["TaxiNodesID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_NEW_TAXI_PATH [58852 / 0xE5E4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
