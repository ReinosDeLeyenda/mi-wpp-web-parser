window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11342", {
  opcode: "OP_11342",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 4) return null;
    const val0 = readU32(bytes, 0);
    const fields = [["Primary Value (Uint32)", `${val0} (0x${val0.toString(16).toUpperCase().padStart(8, "0")})`]];
    if (bytes.length > 4) fields.push(["Extra Byte / Flag", `0x${bytes[4].toString(16).toUpperCase().padStart(2, "0")}`]);
    return { title: "SMSG_ACCOUNT_DATA_SYNC [11342 / 0x2C4E] (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
