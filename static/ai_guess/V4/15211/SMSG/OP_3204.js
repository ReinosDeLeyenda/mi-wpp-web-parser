window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3204", {
  opcode: "OP_3204",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32, readI32 } = window.WPP_AI_GUESS.helpers;
    const mapId = readU32(bytes, 0);
    const zoneId = readU32(bytes, 4);
    const areaId = readU32(bytes, 8);
    const count = readU32(bytes, 17);
    const fields = [
      ["Map ID", `${mapId}`],
      ["Zone ID", `${zoneId}`],
      ["Area ID", `${areaId}`],
      ["State Count", `${count}`]
    ];
    let off = 21;
    for (let i = 0; i < count && off + 8 <= bytes.length; i++) {
      fields.push([`WorldState #${i + 1}`, `ID ${readU32(bytes, off)} = ${readI32(bytes, off + 4)}`]);
      off += 8;
    }
    return {
      title: "SMSG_INIT_WORLD_STATES [3204 / 0x0C84] (V4 / Build 15211)",
      consumed: `${off} / ${bytes.length} bytes`,
      fields
    };
  }
});