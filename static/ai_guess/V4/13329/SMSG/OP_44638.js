window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_44638", {
  opcode: "OP_44638",
  guessedName: "SMSG_NEW_TAXI_PATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["TaxiNodesID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_NEW_TAXI_PATH [44638 / 0xAE5E] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
